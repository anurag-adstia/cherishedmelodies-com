import { readFile } from "node:fs/promises";
import { env } from "../../config/env.js";
import { conflict, notFound, unprocessable } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { DeliveryTier, FunnelOrder, FunnelState, Song, SongAsset, SongWithRelations } from "../../lib/models.js";
import { db, loadSong } from "../../lib/store.js";
import { createStripeSession } from "../../providers/checkout/stripe.js";
import { sendEmail } from "../../providers/email/index.js";
import { storageProvider } from "../../providers/storage/index.js";
import { startGeneration } from "../generation/generation.service.js";
import { approveLyrics, generateLyrics } from "../lyrics/lyrics.service.js";

/**
 * The song preview page (songtoremember.co's waiting-preview section) and what
 * follows it: one free fix, checkout, delivery. The order id is the song id;
 * like the reference site, the id in the link is what grants access.
 */

/** Prices shown on the preview page (cents). Keep in step with client/content/preview.html. */
export const TIER_PRICES: Record<DeliveryTier, number> = { christmas30: 9800, rush: 6900, standard: 3900 };
export const TIER_LABELS: Record<DeliveryTier, string> = {
  christmas30: "Ready in 30 minutes",
  rush: "1-Day Delivery",
  standard: "72-Hour Delivery",
};
export const LYRICS_PDF_PRICE = 900;
export const SECOND_VERSION_PRICE = 1900;
const FREE_FIXES = 1;

export const christmas30Open = () => Date.now() < Date.parse(env.CHRISTMAS30_UNTIL);
export const isChristmasSong = (song: Song) => /^Occasion: Christmas$/m.test(song.story);
export const isPaid = (song: Song) => Boolean(song.funnel?.order?.paidAt);
/** Funnel songs stay preview-only (no full audio, download or share) until paid. */
export const isPreviewLocked = (song: Song) => Boolean(song.returnPath) && !isPaid(song);

export const previewPath = (song: Song) => song.returnPath ?? "/";
export const songPagePath = (song: Song) => (song.returnPath ?? "/preview").replace(/\/preview$/, "/song");

export function getOrderSong(orderId: string): SongWithRelations {
  const song = loadSong(orderId);
  if (!song || !song.returnPath) throw notFound("Order");
  return song;
}

const previewAudioUrl = (songId: string, assetId: string) => `${env.API_PUBLIC_URL}/api/preview/audio?orderId=${songId}&a=${assetId}`;

const audioAssets = (song: SongWithRelations) => song.assets.filter((a) => a.assetType === "audio");

/** The audio the preview plays: the one picked by undo, else the latest. */
function activeAudio(song: SongWithRelations): SongAsset | undefined {
  const all = audioAssets(song);
  const picked = song.funnel?.activeAudioId ? all.find((a) => a.id === song.funnel?.activeAudioId) : undefined;
  return picked ?? all.at(-1);
}

function setFunnel(song: Song, patch: Partial<FunnelState>): void {
  db.songs.update(song.id, (cur) => ({ funnel: { ...(cur.funnel ?? {}), ...patch } }));
}

/** A fix is done once its new audio exists (or failed once its job failed). */
function settleFix(song: SongWithRelations): SongWithRelations {
  const fix = song.funnel?.fix;
  if (!fix || fix.status !== "pending" || !fix.jobStarted) return song;
  const busy = song.status === "QUEUED" || song.status === "GENERATING" || song.jobs.some((j) => j.status === "QUEUED" || j.status === "PROCESSING");
  if (busy) return song;
  const latest = audioAssets(song).at(-1);
  if (song.status === "COMPLETED" && latest && latest.id !== fix.previousAudioId) {
    setFunnel(song, { fix: { ...fix, status: "done" }, activeAudioId: null });
  } else if (song.status === "FAILED" || song.status === "COMPLETED") {
    setFunnel(song, { fix: { ...fix, status: "failed", error: "Generation failed" }, activeAudioId: fix.previousAudioId });
    if (song.status === "FAILED" && fix.previousAudioId) db.songs.update(song.id, { status: "COMPLETED" });
  }
  return loadSong(song.id)!;
}

/** GET /api/preview/status: the shape the preview page script reads. */
export function previewStatus(orderId: string) {
  let song = getOrderSong(orderId);
  song = settleFix(song);
  const fix = song.funnel?.fix;
  const order = song.funnel?.order;
  const job = song.jobs.at(-1);

  if (order?.paidAt) {
    return { status: order.status === "DELIVERED" ? "DELIVERED" : "PAID", redirectTo: `${songPagePath(song)}?songOrderId=${song.id}` };
  }

  let status: string;
  if (fix?.status === "pending") status = "REVISING";
  else if (song.status === "COMPLETED") status = "PREVIEW_READY";
  else if (song.status === "FAILED") status = "GENERATION_FAILED";
  else status = "GENERATING";

  const audio = activeAudio(song);
  return {
    status,
    recipientName: song.recipientName,
    generatingStartedAt: song.jobs[0]?.createdAt ?? null,
    retryInProgress: Boolean(job && job.attempt > 1 && job.status !== "COMPLETED" && job.status !== "FAILED"),
    previewAudioUrl: status === "PREVIEW_READY" || status === "REVISING" ? (audio ? previewAudioUrl(song.id, audio.id) : null) : null,
    previewDurationSecondsOverride: null,
    previewFixAttemptsRemaining: fix ? 0 : FREE_FIXES,
    previewFixPending: fix?.status === "pending",
    previewFixUndoAvailable: fix?.status === "done" && Boolean(fix.previousAudioId),
    lastFixError: fix?.status === "failed" ? fix.error : null,
    christmas: isChristmasSong(song),
    christmas30: christmas30Open(),
  };
}

/** POST /api/preview/fix: the one free change; rewrites the lyrics with the note and makes the song again. */
export async function requestFix(orderId: string, requestText: string) {
  const song = getOrderSong(orderId);
  if (isPaid(song)) throw conflict("This song has already been ordered");
  if (song.funnel?.fix) return { ok: false, reason: "manual_review", message: "You've already used your free change for this song." };
  if (song.status !== "COMPLETED") return { ok: false, message: "Your song is still being made. Please try again in a moment." };
  const text = requestText.trim().slice(0, 500);
  if (!text) return { ok: false, message: "Tell us what you'd like changed." };

  setFunnel(song, { fix: { status: "pending", previousAudioId: activeAudio(song)?.id ?? null, error: null } });
  void (async () => {
    try {
      const lyrics = await generateLyrics(song.userId, song.id, text, { ignoreLimit: true });
      approveLyrics(song.userId, song.id, lyrics.version);
      await startGeneration(song.id, "regenerate");
      const started = loadSong(song.id)!;
      setFunnel(started, { fix: { ...started.funnel!.fix!, jobStarted: true } });
    } catch (error) {
      logger.error({ err: error, songId: song.id }, "Preview fix failed");
      const fresh = loadSong(song.id)!;
      setFunnel(fresh, { fix: { ...fresh.funnel!.fix!, status: "failed", error: error instanceof Error ? error.message : "failed" } });
    }
  })();
  return { ok: true, note: null };
}

/** POST /api/preview/undo-fix: switch between the version before the fix and the corrected one. */
export function undoFix(orderId: string) {
  const song = getOrderSong(orderId);
  const fix = song.funnel?.fix;
  if (fix?.status !== "done" || !fix.previousAudioId) return { ok: false, message: "There is no earlier version to switch to." };
  const showingPrevious = song.funnel?.activeAudioId === fix.previousAudioId;
  const nextId = showingPrevious ? (audioAssets(song).at(-1)?.id ?? null) : fix.previousAudioId;
  setFunnel(song, { activeAudioId: showingPrevious ? null : fix.previousAudioId });
  return { ok: true, previewAudioUrl: nextId ? previewAudioUrl(song.id, nextId) : null };
}

/** First PREVIEW_SECONDS of a song: WAV gets a rewritten header, MP3 is cut by length. */
export async function previewClip(orderId: string, assetId: string): Promise<{ body: Buffer; mimeType: string }> {
  const song = getOrderSong(orderId);
  const asset = audioAssets(song).find((a) => a.id === assetId);
  if (!asset) throw notFound("Audio");
  const file = await readFile(storageProvider().resolve(asset.storageKey));
  return { body: clip(file, asset, env.PREVIEW_SECONDS), mimeType: asset.mimeType };
}

function clip(file: Buffer, asset: SongAsset, seconds: number): Buffer {
  if (asset.mimeType.includes("wav") && file.toString("ascii", 0, 4) === "RIFF") {
    let pos = 12;
    let byteRate = 0;
    while (pos + 8 <= file.length) {
      const id = file.toString("ascii", pos, pos + 4);
      const size = file.readUInt32LE(pos + 4);
      if (id === "fmt ") byteRate = file.readUInt32LE(pos + 16);
      if (id === "data" && byteRate) {
        const keep = Math.min(size, Math.floor(byteRate * seconds));
        const out = Buffer.from(file.subarray(0, pos + 8 + keep));
        out.writeUInt32LE(keep, pos + 4);
        out.writeUInt32LE(out.length - 8, 4);
        return out;
      }
      pos += 8 + size + (size % 2);
    }
    return file;
  }
  const duration = asset.durationSeconds ?? 0;
  if (!duration || duration <= seconds) return file;
  return file.subarray(0, Math.floor(file.length * (seconds / duration)));
}

/** Popup sign-up: saved, and the discount code emailed (Klaviyo's job on the reference site). */
export async function subscribe(email: string, source: string) {
  const normalized = email.trim().toLowerCase();
  if (!db.subscribers.find((s) => s.email === normalized)) {
    db.subscribers.insert({ email: normalized, source });
    void sendEmail({
      to: normalized,
      subject: `Your ${env.WELCOME_DISCOUNT_PERCENT}% off code`,
      text: `Thanks for signing up!\n\nUse code ${env.WELCOME_DISCOUNT_CODE} for ${env.WELCOME_DISCOUNT_PERCENT}% off your first song. It's applied automatically at checkout when you use this email address.\n\nCherished Melodies`,
    });
  }
  return { ok: true };
}

function discountFor(song: Song): number {
  const email = song.contactEmail.trim().toLowerCase();
  return db.subscribers.find((s) => s.email === email) ? env.WELCOME_DISCOUNT_PERCENT : 0;
}

/** POST /api/checkout/create: prices the order server-side and returns where to pay. */
export async function createCheckout(input: {
  orderId: string;
  deliveryTier: DeliveryTier;
  includeLyricsPdf: boolean;
  includeSecondVersion: boolean;
}) {
  const song = getOrderSong(input.orderId);
  if (isPaid(song)) throw conflict("This song has already been ordered");
  if (song.status !== "COMPLETED") throw unprocessable("Your song is not ready yet");
  if (input.deliveryTier === "christmas30" && !christmas30Open()) throw unprocessable("The Christmas 30-minute option has ended");

  const subtotal =
    TIER_PRICES[input.deliveryTier] + (input.includeLyricsPdf ? LYRICS_PDF_PRICE : 0) + (input.includeSecondVersion ? SECOND_VERSION_PRICE : 0);
  const discountPercent = discountFor(song);
  const amountCents = Math.round((subtotal * (100 - discountPercent)) / 100);

  const order: FunnelOrder = {
    status: "AWAITING_CHECKOUT",
    deliveryTier: input.deliveryTier,
    includeLyricsPdf: input.includeLyricsPdf,
    includeSecondVersion: input.includeSecondVersion,
    amountCents,
    discountPercent,
    provider: env.CHECKOUT_PROVIDER,
    checkoutId: null,
    paidAt: null,
    deliveredAt: null,
  };

  const base = env.API_PUBLIC_URL;
  if (env.CHECKOUT_PROVIDER === "stripe") {
    const session = await createStripeSession({
      songId: song.id,
      amountCents,
      name: `Personalized song for ${song.recipientName} (${TIER_LABELS[input.deliveryTier]})`,
      email: song.contactEmail,
      successUrl: `${base}/api/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${base}${previewPath(song)}?songOrderId=${song.id}`,
    });
    setFunnel(song, { order: { ...order, checkoutId: session.id } });
    return { checkoutUrl: session.url };
  }
  setFunnel(song, { order });
  return { checkoutUrl: `${base}/api/checkout/mock?orderId=${song.id}` };
}

/** Payment confirmed: record it, start the second version if bought, deliver the song. */
export async function markPaid(orderId: string, checkoutId: string | null): Promise<Song> {
  const song = getOrderSong(orderId);
  const order = song.funnel?.order;
  if (!order) throw unprocessable("No checkout was started for this song");
  if (order.paidAt) return song;
  if (checkoutId && order.checkoutId && order.checkoutId !== checkoutId) throw conflict("Checkout does not match this order");

  const now = new Date().toISOString();
  setFunnel(song, { order: { ...order, status: "DELIVERED", paidAt: now, deliveredAt: now } });
  logger.info({ songId: song.id, amountCents: order.amountCents, tier: order.deliveryTier }, "Order paid");

  if (order.includeSecondVersion) {
    try {
      await startGeneration(song.id, "regenerate");
    } catch (error) {
      logger.error({ err: error, songId: song.id }, "Second version could not start");
    }
  }
  const user = db.users.get(song.userId);
  void sendEmail({
    to: song.contactEmail || user?.email || "",
    subject: `Your song for ${song.recipientName} is here`,
    text: `Hi ${user?.name ?? ""},\n\nThank you for your order! Listen to and download "${song.title ?? "your song"}" here: ${env.API_PUBLIC_URL}${songPagePath(song)}?songOrderId=${song.id}\n${order.includeSecondVersion ? "\nYour second version is being made and will appear on the same page.\n" : ""}\nCherished Melodies`,
  });
  return loadSong(song.id)!;
}

/** GET /api/order/:id: the bought song (full audio, lyrics, extras). */
export async function orderView(orderId: string) {
  const song = getOrderSong(orderId);
  const order = song.funnel?.order;
  if (!order?.paidAt) throw notFound("Order");
  const all = audioAssets(song);
  const main = activeAudio({ ...song, assets: all.filter((a) => a.createdAt <= order.paidAt!) }) ?? all[0];
  const second = order.includeSecondVersion ? all.filter((a) => a.createdAt > order.paidAt!).at(-1) : undefined;
  const safe = (song.title ?? `song-for-${song.recipientName}`).replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "song";
  const link = async (a: SongAsset, suffix: string) => {
    const ext = a.mimeType.includes("wav") ? "wav" : "mp3";
    const storage = storageProvider();
    return {
      url: await storage.signedUrl(a.storageKey, { ttlSeconds: 6 * 3600 }),
      downloadUrl: await storage.signedUrl(a.storageKey, { ttlSeconds: 6 * 3600, downloadName: `${safe}${suffix}.${ext}` }),
    };
  };
  const audios = [];
  if (main) audios.push({ label: "Your song", ...(await link(main, "")) });
  if (second) audios.push({ label: "Second version", ...(await link(second, "-version-2")) });
  const approved = song.lyrics.find((l) => l.approved) ?? song.lyrics.at(-1);
  return {
    title: song.title ?? approved?.content.title ?? `A Song for ${song.recipientName}`,
    recipientName: song.recipientName,
    senderName: song.senderName,
    deliveryTier: order.deliveryTier,
    includeLyricsPdf: order.includeLyricsPdf,
    lyrics: approved?.content ?? null,
    audios,
    secondVersionPending: order.includeSecondVersion && !second,
  };
}

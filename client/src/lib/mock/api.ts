"use client";

import type {
  GenerationJob,
  GenerationStage,
  LyricsContent,
  LyricsVersion,
  Occasion,
  PlanId,
  Song,
  SongFormInput,
} from "../types";
import { newId, sleep } from "../format";
import { PLANS } from "../options";
import { MAX_SONG_SECONDS } from "../lyricsBudget";
import { MOCK_USER, SAMPLE_AUDIO_URLS } from "./data";
import { generateMockLyrics } from "./lyrics";
import { getSong as readSong, getSongs, onHydrated, patchSong, removeSong, upsertSong } from "../store";
import { approvedLyrics, latestLyrics } from "../songHelpers";
import type { SharedSong } from "../api/songs";

/**
 * Fake backend. Every function here mirrors a planned API endpoint and
 * resolves after a short delay so loading states are visible in the UI.
 * Replace this module with real fetch calls when the server exists.
 */

const STAGES: GenerationStage[] = ["preparing", "composing", "vocals", "finalizing", "done"];
const STAGE_MS = 2600;

const activeTimers = new Map<string, ReturnType<typeof setTimeout>>();

// ---------- Songs ----------

export async function createDraft(input: SongFormInput, occasion?: Occasion): Promise<Song> {
  await sleep(400);
  const now = new Date().toISOString();
  const song: Song = {
    ...input,
    id: newId("song"),
    userId: MOCK_USER.id,
    senderName: MOCK_USER.name.split(" ")[0],
    occasion: occasion ?? "just_because",
    mood: "romantic",
    duration: "standard",
    title: null,
    status: "DRAFT",
    lyrics: [],
    jobs: [],
    assets: [],
    payments: [],
    shareToken: null,
    createdAt: now,
    updatedAt: now,
  };
  upsertSong(song);
  return song;
}

export async function updateDraft(id: string, input: SongFormInput): Promise<Song> {
  await sleep(200);
  patchSong(id, (s) => ({ ...s, ...input }));
  return readSong(id)!;
}

export async function deleteSong(id: string): Promise<void> {
  await sleep(250);
  const timer = activeTimers.get(id);
  if (timer) clearTimeout(timer);
  removeSong(id);
}

// ---------- Lyrics ----------

export async function generateLyrics(songId: string, note?: string): Promise<LyricsVersion> {
  // Simulates a Claude call.
  await sleep(1800 + Math.random() * 600);
  const song = readSong(songId);
  if (!song) throw new Error("Song not found");
  const version = (latestLyrics(song)?.version ?? 0) + 1;
  const content = generateMockLyrics(song, version - 1);
  const lyrics: LyricsVersion = {
    id: newId("lyr"),
    version,
    content,
    approved: false,
    createdAt: new Date().toISOString(),
    note,
  };
  patchSong(songId, (s) => ({
    ...s,
    title: s.title ?? content.title,
    status: s.status === "DRAFT" ? "LYRICS_GENERATED" : s.status,
    lyrics: [...s.lyrics.map((v) => ({ ...v, approved: false })), lyrics],
  }));
  return lyrics;
}

export async function updateLyrics(songId: string, version: number, content: LyricsContent): Promise<void> {
  await sleep(150);
  patchSong(songId, (s) => ({
    ...s,
    title: content.title,
    lyrics: s.lyrics.map((v) => (v.version === version ? { ...v, content } : v)),
  }));
}

export async function approveLyrics(songId: string, version: number): Promise<Song> {
  await sleep(300);
  patchSong(songId, (s) => ({
    ...s,
    status: s.payments.some((p) => p.status === "PAID") ? s.status : "AWAITING_PAYMENT",
    lyrics: s.lyrics.map((v) => ({ ...v, approved: v.version === version })),
  }));
  return readSong(songId)!;
}

// ---------- Payments ----------

export interface CheckoutOrder {
  orderId: string;
  amountMinor: number;
  currency: "INR";
  planId: PlanId;
}

export async function createCheckout(songId: string, planId: PlanId): Promise<CheckoutOrder> {
  await sleep(500);
  const plan = PLANS.find((p) => p.id === planId)!;
  const order: CheckoutOrder = {
    orderId: newId("order"),
    amountMinor: plan.priceMinor,
    currency: "INR",
    planId,
  };
  patchSong(songId, (s) => ({
    ...s,
    payments: [
      ...s.payments.filter((p) => p.status !== "PENDING"),
      {
        id: order.orderId,
        provider: "razorpay",
        planId,
        amountMinor: plan.priceMinor,
        currency: "INR",
        status: "PENDING",
        createdAt: new Date().toISOString(),
      },
    ],
  }));
  return order;
}

/** Simulates the payment webhook: marks paid, queues the generation job. */
export async function confirmPayment(songId: string, orderId: string): Promise<Song> {
  await sleep(1400);
  patchSong(songId, (s) => ({
    ...s,
    payments: s.payments.map((p) =>
      p.id === orderId ? { ...p, status: "PAID", providerPaymentId: `pay_R${orderId.slice(-6).toUpperCase()}` } : p,
    ),
  }));
  return startGeneration(songId);
}

// ---------- Generation ----------

export async function startGeneration(songId: string): Promise<Song> {
  const song = readSong(songId);
  if (!song) throw new Error("Song not found");
  if (!approvedLyrics(song)) throw new Error("Lyrics must be approved first");
  if (!song.payments.some((p) => p.status === "PAID")) throw new Error("Payment required");

  const attempt = song.jobs.length + 1;
  const job: GenerationJob = {
    id: newId("job"),
    provider: "elevenlabs",
    status: "QUEUED",
    stage: "preparing",
    attempt,
    createdAt: new Date().toISOString(),
  };
  patchSong(songId, (s) => ({ ...s, status: "QUEUED", jobs: [...s.jobs, job] }));
  scheduleStage(songId, job.id, 0);
  return readSong(songId)!;
}

export async function regenerateSong(songId: string): Promise<Song> {
  await sleep(400);
  return startGeneration(songId);
}

export async function retryFailed(songId: string): Promise<Song> {
  await sleep(400);
  return startGeneration(songId);
}

function scheduleStage(songId: string, jobId: string, stageIndex: number) {
  const timer = setTimeout(() => advance(songId, jobId, stageIndex), stageIndex === 0 ? 900 : STAGE_MS);
  activeTimers.set(songId, timer);
}

function advance(songId: string, jobId: string, stageIndex: number) {
  const song = readSong(songId);
  if (!song) return;
  const job = song.jobs.find((j) => j.id === jobId);
  if (!job || job.status === "COMPLETED" || job.status === "FAILED") return;

  const stage = STAGES[stageIndex];
  const now = new Date().toISOString();

  if (stage === "done") {
    const durationSeconds = Math.min(MAX_SONG_SECONDS, song.duration === "short" ? 61 : 114);
    const audioIndex = (song.jobs.length + song.id.length) % SAMPLE_AUDIO_URLS.length;
    patchSong(songId, (s) => ({
      ...s,
      status: "COMPLETED",
      jobs: s.jobs.map((j) =>
        j.id === jobId
          ? { ...j, status: "COMPLETED", stage: "done", completedAt: now, providerJobId: j.providerJobId ?? `el_${jobId.slice(-8)}` }
          : j,
      ),
      assets: [
        ...s.assets,
        {
          id: newId("ast"),
          assetType: "audio",
          url: SAMPLE_AUDIO_URLS[audioIndex],
          mimeType: "audio/mpeg",
          sizeBytes: 2_400_000 + durationSeconds * 16_000,
          durationSeconds,
          createdAt: now,
        },
      ],
    }));
    activeTimers.delete(songId);
    return;
  }

  patchSong(songId, (s) => ({
    ...s,
    status: "GENERATING",
    jobs: s.jobs.map((j) =>
      j.id === jobId
        ? {
            ...j,
            status: "PROCESSING",
            stage,
            startedAt: j.startedAt ?? now,
            providerJobId: j.providerJobId ?? `el_${jobId.slice(-8)}`,
          }
        : j,
    ),
  }));
  scheduleStage(songId, jobId, stageIndex + 1);
}

/** Resume any in-flight mock jobs after a page reload (mock mode only). */
if (process.env.NEXT_PUBLIC_USE_MOCK_API === "true") onHydrated((songs) => {
  for (const song of songs) {
    if (song.status !== "QUEUED" && song.status !== "GENERATING") continue;
    const job = song.jobs.find((j) => j.status === "QUEUED" || j.status === "PROCESSING");
    if (!job || activeTimers.has(song.id)) continue;
    const idx = Math.max(0, STAGES.indexOf(job.stage));
    scheduleStage(song.id, job.id, idx);
  }
});

// ---------- Sharing ----------

export async function setSharing(songId: string, enabled: boolean): Promise<string | null> {
  await sleep(300);
  const token = enabled ? newId("shr") : null;
  patchSong(songId, (s) => ({ ...s, shareToken: enabled ? (s.shareToken ?? token) : null }));
  return readSong(songId)?.shareToken ?? null;
}

// ---------- Reads ----------

export async function getSong(id: string): Promise<Song> {
  await sleep(120);
  const song = readSong(id);
  if (!song) throw new Error("Song not found");
  return song;
}

export async function listSongs(): Promise<Song[]> {
  await sleep(150);
  return getSongs();
}

export async function getShared(token: string): Promise<SharedSong> {
  await sleep(150);
  const song = getSongs().find((s) => s.shareToken === token && s.status === "COMPLETED");
  if (!song) throw new Error("Shared song not found");
  const audio = song.assets.filter((a) => a.assetType === "audio").at(-1);
  return {
    title: song.title,
    senderName: song.senderName,
    recipientName: song.recipientName,
    occasion: song.occasion,
    genre: song.genre,
    vocals: song.vocals,
    lyrics: approvedLyrics(song)?.content ?? latestLyrics(song)?.content ?? null,
    audio: audio ? { url: audio.url, mimeType: audio.mimeType, durationSeconds: audio.durationSeconds } : null,
    createdAt: song.createdAt,
  };
}

export { latestLyrics, approvedLyrics, currentJob, audioAsset, paidPlan } from "../songHelpers";

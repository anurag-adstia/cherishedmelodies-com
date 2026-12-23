import { env } from "../../config/env.js";
import { GenerationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { GenerationStage } from "../../lib/models.js";
import { db, loadSong } from "../../lib/store.js";
import { sendEmail } from "../../providers/email/index.js";
import { songPagePath } from "../funnel/funnel.service.js";
import { musicProvider } from "../../providers/music/index.js";
import { storageProvider } from "../../providers/storage/index.js";
import { DURATION_SECONDS } from "../../shared/plans.js";
import { LyricsContentSchema, SongFormSchema, type DurationOption } from "../../shared/types.js";

/** Jobs stuck in PROCESSING longer than this are presumed dead (process crashed mid-call). */
export const STALE_JOB_MS = 20 * 60 * 1000;

/**
 * Runs one generation attempt end to end. Throws GenerationError so the queue
 * layer can decide whether to retry; stored state is always left consistent.
 */
export async function processGeneration(jobId: string, attempt: number, maxAttempts: number): Promise<void> {
  const job = db.jobs.get(jobId);
  if (!job) {
    logger.warn({ jobId }, "Generation job vanished before processing");
    return;
  }
  if (job.status === "COMPLETED" || job.status === "FAILED") return; // already handled

  const song = loadSong(job.songId);
  if (!song) {
    db.jobs.update(jobId, { status: "FAILED", errorCode: "SONG_DELETED", errorMessage: "The song no longer exists.", completedAt: new Date().toISOString() });
    return;
  }
  const user = db.users.get(song.userId);
  const approved = song.lyrics.find((l) => l.approved);
  const paid = song.payments.some((p) => p.status === "PAID");

  const fail = async (code: string, message: string, transient: boolean): Promise<never> => {
    const finalAttempt = !transient || attempt >= maxAttempts;
    db.jobs.update(
      jobId,
      finalAttempt
        ? { status: "FAILED", errorCode: code, errorMessage: message, completedAt: new Date().toISOString() }
        : { status: "QUEUED", errorCode: code, errorMessage: message, attempt: attempt + 1 },
    );
    db.songs.update(song.id, { status: finalAttempt ? "FAILED" : "QUEUED" });
    if (finalAttempt && user) {
      void sendEmail({
        to: song.contactEmail || user.email,
        subject: `We hit a snag with your song for ${song.recipientName}`,
        text: `Hi ${user.name},\n\nThe audio for "${song.title ?? "your song"}" could not be generated (${code}). Reply to this email and we'll make it again for free.\n\nCherished Melodies`,
      });
    }
    throw new GenerationError(code, message, transient);
  };

  if (!approved) await fail("NO_APPROVED_LYRICS", "No approved lyric version was found.", false);
  if (env.REQUIRE_PAYMENT && !paid) await fail("PAYMENT_REQUIRED", "No verified payment exists for this song.", false);

  const lyrics = LyricsContentSchema.safeParse(approved!.content);
  if (!lyrics.success) await fail("INVALID_LYRICS", "Approved lyrics failed validation.", false);
  const form = SongFormSchema.safeParse(song);
  if (!form.success) await fail("INVALID_SONG", "Song details failed validation.", false);

  const setStage = (stage: GenerationStage) => {
    db.jobs.update(jobId, { stage });
  };

  db.jobs.update(jobId, { status: "PROCESSING", stage: "preparing", attempt, startedAt: job.startedAt ?? new Date().toISOString(), errorCode: null, errorMessage: null });
  db.songs.update(song.id, { status: "GENERATING" });

  const provider = musicProvider();
  const durationSeconds = DURATION_SECONDS[song.duration as DurationOption] ?? 120;

  try {
    const result = await provider.generate({ song: { ...form.data!, senderName: song.senderName }, lyrics: lyrics.data!, durationSeconds }, { onStage: setStage });

    setStage("finalizing");
    const key = `songs/${song.userId}/${song.id}/${jobId}.${result.fileExtension}`;
    const stored = await storageProvider().put(key, result.audio, result.mimeType);

    db.assets.insert({
      songId: song.id,
      jobId,
      assetType: "audio",
      storageKey: stored.key,
      mimeType: result.mimeType,
      sizeBytes: stored.sizeBytes,
      durationSeconds: result.durationSeconds ?? durationSeconds,
    });
    db.jobs.update(jobId, { status: "COMPLETED", stage: "done", providerJobId: result.providerJobId ?? null, completedAt: new Date().toISOString() });
    db.songs.update(song.id, { status: "COMPLETED" });
    await db.flush();

    logger.info({ jobId, songId: song.id, provider: provider.name, bytes: stored.sizeBytes, key: stored.key }, "Song generated");
    if (user) {
      const fresh = db.songs.get(song.id) ?? song;
      if (fresh.returnPath) {
        // Funnel songs: before purchase, the preview page; after, the bought song's page (second version).
        const paid = Boolean(fresh.funnel?.order?.paidAt);
        const link = paid
          ? `${env.API_PUBLIC_URL}${songPagePath(fresh)}?songOrderId=${song.id}`
          : `${env.API_PUBLIC_URL}${fresh.returnPath}?songOrderId=${song.id}`;
        void sendEmail({
          to: song.contactEmail || user.email,
          subject: paid ? `Your second version for ${song.recipientName} is ready` : `Your preview for ${song.recipientName} is ready`,
          text: paid
            ? `Hi ${user.name},\n\nYour second version of "${song.title ?? "your song"}" is ready. Listen and download it here: ${link}\n\nCherished Melodies`
            : `Hi ${user.name},\n\nYour free preview of "${song.title ?? "your song"}" is ready. Listen to it here: ${link}\n\nCherished Melodies`,
        });
      } else {
        void sendEmail({
          to: song.contactEmail || user.email,
          subject: `Your song for ${song.recipientName} is ready`,
          text: `Hi ${user.name},\n\n"${song.title ?? "Your song"}" is ready. Listen and download it from your account.\n\nCherished Melodies`,
        });
      }
    }
  } catch (error) {
    if (error instanceof GenerationError) {
      logger.warn({ jobId, code: error.code, transient: error.transient, attempt }, error.message);
      await fail(error.code, error.message, error.transient);
    }
    logger.error({ jobId, err: error }, "Unexpected generation failure");
    await fail("INTERNAL_ERROR", "An unexpected error occurred while generating the song.", true);
  }
}

/** Marks jobs that have been PROCESSING (or QUEUED from before a restart) for too long as failed so users can retry. */
export function reconcileStaleJobs(): number {
  const cutoff = new Date(Date.now() - STALE_JOB_MS).toISOString();
  const stale = db.jobs.filter((j) => (j.status === "PROCESSING" || j.status === "QUEUED") && j.updatedAt < cutoff);
  for (const job of stale) {
    db.jobs.update(job.id, { status: "FAILED", errorCode: "STALE_JOB", errorMessage: "The generation did not finish in time.", completedAt: new Date().toISOString() });
    db.songs.update(job.songId, { status: "FAILED" });
    logger.warn({ jobId: job.id }, "Marked stale generation job as failed");
  }
  return stale.length;
}

/**
 * After a restart, jobs that were in flight have no runner. Re-queue the ones
 * that were still QUEUED and fail the ones that were mid-call, since a
 * synchronous music API cannot be resumed.
 */
export function recoverInterruptedJobs(enqueue: (data: { jobId: string; songId: string }) => Promise<void>): { requeued: number; failed: number } {
  let requeued = 0;
  let failed = 0;
  for (const job of db.jobs.filter((j) => j.status === "PROCESSING")) {
    db.jobs.update(job.id, { status: "FAILED", errorCode: "INTERRUPTED", errorMessage: "The server restarted during generation.", completedAt: new Date().toISOString() });
    db.songs.update(job.songId, { status: "FAILED" });
    failed++;
  }
  for (const job of db.jobs.filter((j) => j.status === "QUEUED")) {
    void enqueue({ jobId: job.id, songId: job.songId });
    requeued++;
  }
  return { requeued, failed };
}

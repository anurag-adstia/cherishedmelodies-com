import { env } from "../../config/env.js";
import { conflict, notFound, unprocessable } from "../../lib/errors.js";
import type { SongLyrics, SongWithRelations } from "../../lib/models.js";
import { db } from "../../lib/store.js";
import { lyricsProvider } from "../../providers/lyrics/index.js";
import { DURATION_SECONDS, PLANS } from "../../shared/plans.js";
import { estimateDurationSeconds, fitToBudget, lyricPlanFor } from "../../shared/lyricsBudget.js";
import { logger } from "../../lib/logger.js";
import { LyricsContentSchema, SongFormSchema, type DurationOption, type LyricsContent, type PlanId } from "../../shared/types.js";
import { getOwnedSong } from "../songs/songs.service.js";

function assertNotBusy(song: SongWithRelations) {
  if (song.status === "QUEUED" || song.status === "GENERATING") throw conflict("Lyrics are locked while audio is being generated");
}

export async function generateLyrics(userId: string, songId: string, note?: string, opts: { ignoreLimit?: boolean } = {}): Promise<SongLyrics> {
  const song = getOwnedSong(userId, songId);
  assertNotBusy(song);

  const paidPlan = song.payments.find((p) => p.status === "PAID")?.planId as PlanId | undefined;
  const unlimited = paidPlan ? PLANS[paidPlan].unlimitedRevisions : false;
  if (!unlimited && !opts.ignoreLimit && song.lyrics.length >= env.MAX_LYRIC_VERSIONS) {
    throw unprocessable(`You have reached the limit of ${env.MAX_LYRIC_VERSIONS} lyric versions for this song. Edit a version directly, or upgrade to Premium for unlimited rewrites.`);
  }

  const form = { ...SongFormSchema.parse(song), senderName: song.senderName };
  const previousVersions = song.lyrics.map((l) => LyricsContentSchema.safeParse(l.content)).flatMap((r) => (r.success ? [r.data] : []));
  const plan = lyricPlanFor(song.duration);

  const raw = await lyricsProvider().generate({
    song: form,
    previousVersions,
    note,
    durationSeconds: DURATION_SECONDS[song.duration as DurationOption] ?? 120,
    plan,
  });

  // Never store lyrics that would sing past the two-minute cap.
  const fitted = fitToBudget(raw, plan);
  if (fitted.trimmed) {
    logger.warn({ songId, estimated: estimateDurationSeconds(raw), max: plan.maxSeconds }, "Lyrics exceeded the length budget and were trimmed");
  }
  const content = fitted.content;

  // Re-read: the song may have changed while the model was writing.
  const fresh = getOwnedSong(userId, songId);
  assertNotBusy(fresh);
  const version = (fresh.lyrics.at(-1)?.version ?? 0) + 1;

  db.lyrics.updateWhere((l) => l.songId === songId && l.approved, { approved: false });
  const created = db.lyrics.insert({ songId, version, content, approved: false, note: note?.trim() || null });
  db.songs.update(songId, {
    title: fresh.title ?? content.title,
    // Approval was just cleared, so a song awaiting payment drops back to having lyrics; a draft now has lyrics.
    status: fresh.status === "DRAFT" || fresh.status === "AWAITING_PAYMENT" ? "LYRICS_GENERATED" : fresh.status,
  });
  return created;
}

export function listLyrics(userId: string, songId: string): SongLyrics[] {
  return getOwnedSong(userId, songId).lyrics;
}

export function updateLyrics(userId: string, songId: string, version: number, content: LyricsContent): SongLyrics {
  const song = getOwnedSong(userId, songId);
  assertNotBusy(song);
  const existing = song.lyrics.find((l) => l.version === version);
  if (!existing) throw notFound("Lyric version");
  const plan = lyricPlanFor(song.duration);
  const estimated = estimateDurationSeconds(content);
  if (estimated > plan.maxSeconds) {
    throw unprocessable(`These lyrics would run about ${estimated} seconds; the limit is ${plan.maxSeconds} seconds. Remove a few lines.`);
  }
  const updated = db.lyrics.update(existing.id, { content });
  db.songs.update(songId, { title: content.title });
  return updated;
}

export function approveLyrics(userId: string, songId: string, version: number): SongWithRelations {
  const song = getOwnedSong(userId, songId);
  assertNotBusy(song);
  if (!song.lyrics.some((l) => l.version === version)) throw notFound("Lyric version");

  const paid = song.payments.some((p) => p.status === "PAID");
  db.lyrics.updateWhere((l) => l.songId === songId, (l) => ({ approved: l.version === version }));
  db.songs.update(songId, {
    status: paid || song.status === "COMPLETED" || song.status === "FAILED" ? song.status : "AWAITING_PAYMENT",
  });
  return getOwnedSong(userId, songId);
}

import type { GenerationJob, LyricsVersion, PlanId, Song, SongAsset } from "./types";

export function latestLyrics(song: Song): LyricsVersion | undefined {
  return song.lyrics.reduce<LyricsVersion | undefined>((best, v) => (!best || v.version > best.version ? v : best), undefined);
}

export function approvedLyrics(song: Song): LyricsVersion | undefined {
  return song.lyrics.find((v) => v.approved);
}

export function currentJob(song: Song): GenerationJob | undefined {
  return song.jobs[song.jobs.length - 1];
}

export function audioAsset(song: Song): SongAsset | undefined {
  const audio = song.assets.filter((a) => a.assetType === "audio");
  return audio[audio.length - 1];
}

export function paidPlan(song: Song): PlanId | undefined {
  return song.payments.find((p) => p.status === "PAID")?.planId;
}

export function isInFlight(song: Song): boolean {
  return song.status === "QUEUED" || song.status === "GENERATING";
}

import { randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import { conflict, notFound, unprocessable } from "../../lib/errors.js";
import type { SongStatus, SongWithRelations } from "../../lib/models.js";
import { db, deleteSongCascade, loadSong, withRelations } from "../../lib/store.js";
import { storageProvider } from "../../providers/storage/index.js";
import type { SongFormInput } from "../../shared/types.js";
import { isPreviewLocked } from "../funnel/funnel.service.js";

const EDITABLE: SongStatus[] = ["DRAFT", "LYRICS_GENERATED", "AWAITING_PAYMENT", "FAILED", "COMPLETED"];
const BUSY: SongStatus[] = ["QUEUED", "GENERATING"];

/** Loads a song the user owns, or 404s. Other users' songs are indistinguishable from missing ones. */
export function getOwnedSong(userId: string, songId: string): SongWithRelations {
  const song = loadSong(songId);
  if (!song || song.userId !== userId) throw notFound("Song");
  return song;
}

export function listSongs(userId: string): SongWithRelations[] {
  return db.songs
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(withRelations);
}

function senderNameFor(userId: string): string {
  return db.users.get(userId)?.name.split(/\s+/)[0] ?? "Me";
}

export function createSong(userId: string, input: SongFormInput, returnPath: string | null = null): SongWithRelations {
  const song = db.songs.insert({
    userId,
    returnPath,
    title: null,
    status: "DRAFT",
    shareToken: null,
    senderName: senderNameFor(userId),
    ...input,
    contactPhone: input.contactPhone ?? null,
  });
  return withRelations(song);
}

export function updateSong(userId: string, songId: string, input: SongFormInput): SongWithRelations {
  const song = getOwnedSong(userId, songId);
  if (!EDITABLE.includes(song.status)) throw conflict("This song cannot be edited while audio is being generated");
  if (song.payments.some((p) => p.status === "PAID") && input.duration !== song.duration) {
    throw unprocessable("The song length cannot change after payment");
  }
  db.songs.update(songId, { ...input, contactPhone: input.contactPhone ?? null });
  return getOwnedSong(userId, songId);
}

export async function deleteSong(userId: string, songId: string): Promise<void> {
  const song = getOwnedSong(userId, songId);
  if (BUSY.includes(song.status)) throw conflict("Wait for the current generation to finish before deleting");
  deleteSongCascade(songId);
  await Promise.allSettled(song.assets.map((a) => storageProvider().delete(a.storageKey)));
}

export function setSharing(userId: string, songId: string, enabled: boolean): string | null {
  const song = getOwnedSong(userId, songId);
  if (enabled && song.status !== "COMPLETED") throw unprocessable("Only completed songs can be shared");
  if (enabled && isPreviewLocked(song)) throw unprocessable("Order the song to share it");
  const shareToken = enabled ? (song.shareToken ?? randomBytes(18).toString("base64url")) : null;
  db.songs.update(songId, { shareToken });
  return shareToken;
}

export function latestAudio(song: SongWithRelations) {
  return song.assets.filter((a) => a.assetType === "audio").at(-1);
}

export async function downloadUrl(userId: string, songId: string): Promise<{ url: string; mimeType: string; expiresAt: string }> {
  const song = getOwnedSong(userId, songId);
  if (isPreviewLocked(song)) throw unprocessable("Order the song to download it");
  const audio = latestAudio(song);
  if (!audio) throw notFound("Audio");
  const safeTitle = (song.title ?? `song-for-${song.recipientName}`).replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "song";
  const ext = audio.mimeType.includes("wav") ? "wav" : "mp3";
  const url = await storageProvider().signedUrl(audio.storageKey, { ttlSeconds: env.DOWNLOAD_URL_TTL_SECONDS, downloadName: `${safeTitle}.${ext}` });
  return { url, mimeType: audio.mimeType, expiresAt: new Date(Date.now() + env.DOWNLOAD_URL_TTL_SECONDS * 1000).toISOString() };
}

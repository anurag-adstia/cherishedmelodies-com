import { env } from "../../config/env.js";
import type { GenerationJob, Payment, SongAsset, SongLyrics, SongWithRelations } from "../../lib/models.js";
import { storageProvider } from "../../providers/storage/index.js";
import { isPreviewLocked } from "../funnel/funnel.service.js";

export type { SongWithRelations } from "../../lib/models.js";

const opt = <T>(v: T | null): T | undefined => (v === null ? undefined : v);

export function serializeLyrics(l: SongLyrics) {
  return { id: l.id, version: l.version, content: l.content, approved: l.approved, note: opt(l.note), createdAt: l.createdAt };
}

export function serializeJob(j: GenerationJob) {
  return {
    id: j.id,
    provider: j.provider,
    providerJobId: opt(j.providerJobId),
    status: j.status,
    stage: j.stage,
    attempt: j.attempt,
    errorCode: opt(j.errorCode),
    errorMessage: opt(j.errorMessage),
    startedAt: opt(j.startedAt),
    completedAt: opt(j.completedAt),
    createdAt: j.createdAt,
  };
}

export function serializePayment(p: Payment) {
  return {
    id: p.id,
    provider: p.provider,
    providerOrderId: opt(p.providerOrderId),
    providerPaymentId: opt(p.providerPaymentId),
    planId: p.planId,
    amountMinor: p.amountMinor,
    currency: p.currency,
    status: p.status,
    createdAt: p.createdAt,
  };
}

export async function serializeAsset(a: SongAsset, downloadName?: string) {
  const url = await storageProvider().signedUrl(a.storageKey, { ttlSeconds: env.DOWNLOAD_URL_TTL_SECONDS, downloadName });
  return { id: a.id, assetType: a.assetType, url, mimeType: a.mimeType, sizeBytes: a.sizeBytes, durationSeconds: opt(a.durationSeconds), createdAt: a.createdAt };
}

/** Shape consumed by the client's `Song` type. Asset URLs are short-lived signed links. */
export async function serializeSong(song: SongWithRelations) {
  return {
    id: song.id,
    userId: song.userId,
    title: song.title,
    status: song.status,
    senderName: song.senderName,
    relationship: song.relationship,
    recipientName: song.recipientName,
    genre: song.genre,
    vocals: song.vocals,
    story: song.story,
    contactEmail: song.contactEmail,
    contactPhone: opt(song.contactPhone),
    occasion: song.occasion,
    mood: song.mood,
    language: song.language,
    duration: song.duration,
    shareToken: song.shareToken,
    lyrics: song.lyrics.map(serializeLyrics),
    jobs: song.jobs.map(serializeJob),
    // Funnel songs: full audio only after purchase (the preview page plays a clip).
    assets: await Promise.all(song.assets.filter((a) => a.assetType !== "audio" || !isPreviewLocked(song)).map((a) => serializeAsset(a))),
    payments: song.payments.map(serializePayment),
    createdAt: song.createdAt,
    updatedAt: song.updatedAt,
  };
}

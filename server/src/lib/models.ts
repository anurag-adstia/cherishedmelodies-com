import type { LyricsContent } from "../shared/types.js";

/** Records persisted in the JSON store. Dates are ISO strings so the file stays human-readable. */

export type Role = "USER" | "ADMIN";
export type SongStatus = "DRAFT" | "LYRICS_GENERATED" | "AWAITING_PAYMENT" | "QUEUED" | "GENERATING" | "COMPLETED" | "FAILED" | "CANCELLED";
export type GenerationStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";
export type GenerationStage = "preparing" | "composing" | "vocals" | "finalizing" | "done";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type AssetType = "audio" | "cover";

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface User extends BaseRecord {
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
}

export interface Song extends BaseRecord {
  userId: string;
  title: string | null;
  /** From the account that created the song; the funnel does not ask for it. */
  senderName: string;
  // Funnel step 1
  relationship: string;
  recipientName: string;
  // Funnel step 2
  genre: string;
  vocals: string;
  // Funnel step 3
  story: string;
  // Funnel step 4
  contactEmail: string;
  contactPhone: string | null;
  // Defaults the funnel does not ask for
  occasion: string;
  mood: string;
  language: string;
  duration: string;
  status: SongStatus;
  shareToken: string | null;
  /** Funnel preview page the song was made from (e.g. /cherished-musical-memories/<code>/preview); used for the "ready" email link. */
  returnPath?: string | null;
  /** Funnel preview page state: which audio is shown, the one free fix, and the order. */
  funnel?: FunnelState;
}

export type DeliveryTier = "christmas30" | "rush" | "standard";

export interface FunnelOrder {
  status: "AWAITING_CHECKOUT" | "PAID" | "DELIVERED";
  deliveryTier: DeliveryTier;
  includeLyricsPdf: boolean;
  includeSecondVersion: boolean;
  amountCents: number;
  discountPercent: number;
  provider: string;
  checkoutId: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
}

export interface FunnelState {
  /** The audio the preview plays; null means the latest. */
  activeAudioId?: string | null;
  fix?: { status: "pending" | "done" | "failed"; previousAudioId: string | null; error: string | null; jobStarted?: boolean };
  order?: FunnelOrder;
}

/** Email from the "Before you go" popup; gets the 10% discount at checkout. */
export interface Subscriber extends BaseRecord {
  email: string;
  source: string;
}

export interface SongLyrics extends BaseRecord {
  songId: string;
  version: number;
  content: LyricsContent;
  approved: boolean;
  note: string | null;
}

export interface GenerationJob extends BaseRecord {
  songId: string;
  provider: string;
  providerJobId: string | null;
  status: GenerationStatus;
  stage: GenerationStage;
  attempt: number;
  errorCode: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

export interface SongAsset extends BaseRecord {
  songId: string;
  jobId: string | null;
  assetType: AssetType;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number | null;
}

export interface Payment extends BaseRecord {
  songId: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  planId: string;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
}

export interface WebhookEvent extends BaseRecord {
  provider: string;
  eventId: string;
  eventType: string;
  payload: unknown;
}

export interface SongWithRelations extends Song {
  lyrics: SongLyrics[];
  jobs: GenerationJob[];
  assets: SongAsset[];
  payments: Payment[];
}

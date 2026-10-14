export type SongStatus =
  | "DRAFT"
  | "LYRICS_GENERATED"
  | "AWAITING_PAYMENT"
  | "QUEUED"
  | "GENERATING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type GenerationStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";

export type GenerationStage =
  | "preparing"
  | "composing"
  | "vocals"
  | "finalizing"
  | "done";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type Occasion =
  | "birthday"
  | "anniversary"
  | "wedding"
  | "proposal"
  | "valentines"
  | "friendship"
  | "family"
  | "memorial"
  | "just_because";

export type Genre = "pop" | "country" | "rock" | "rnb" | "jazz" | "gospel" | "rap" | "hiphop";

export type Relationship =
  | "husband"
  | "wife"
  | "boyfriend"
  | "girlfriend"
  | "children"
  | "father"
  | "mother"
  | "sibling"
  | "friend"
  | "myself"
  | "other";

export type Mood = "romantic" | "happy" | "emotional" | "nostalgic" | "energetic";

export type Language = "hindi" | "english" | "hinglish" | "punjabi" | "tamil";

export type VocalPreference = "female" | "male" | "surprise";

export type DurationOption = "short" | "standard";

export type PlanId = "short" | "standard" | "premium";

export type LyricSectionType =
  | "intro"
  | "verse"
  | "pre_chorus"
  | "chorus"
  | "bridge"
  | "outro";

export interface LyricSection {
  type: LyricSectionType;
  lines: string[];
}

export interface LyricsContent {
  title: string;
  language: Language;
  genre: Genre;
  mood: Mood;
  sections: LyricSection[];
}

export interface LyricsVersion {
  id: string;
  version: number;
  content: LyricsContent;
  approved: boolean;
  createdAt: string;
  note?: string;
}

export interface GenerationJob {
  id: string;
  provider: string;
  providerJobId?: string;
  status: GenerationStatus;
  stage: GenerationStage;
  attempt: number;
  errorCode?: string;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface SongAsset {
  id: string;
  assetType: "audio" | "cover";
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  provider: "razorpay" | "stripe";
  providerPaymentId?: string;
  planId: PlanId;
  amountMinor: number;
  currency: "INR";
  status: PaymentStatus;
  createdAt: string;
}

/** Everything the four-step funnel collects. */
export interface SongFormInput {
  relationship: Relationship;
  recipientName: string;
  genre: Genre;
  vocals: VocalPreference;
  language: Language;
  story: string;
  contactEmail: string;
  contactPhone?: string;
}

export interface Song extends SongFormInput {
  id: string;
  userId: string;
  title: string | null;
  /** Derived from the signed-in user; the funnel does not ask for it. */
  senderName: string;
  /** Not asked in the funnel. Set from a landing-page link, otherwise a default. */
  occasion: Occasion;
  mood: Mood;
  duration: DurationOption;
  status: SongStatus;
  lyrics: LyricsVersion[];
  jobs: GenerationJob[];
  assets: SongAsset[];
  payments: Payment[];
  shareToken: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarInitials: string;
  credits: number;
  memberSince: string;
}

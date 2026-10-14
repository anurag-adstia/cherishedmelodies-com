import type { LyricsContent, LyricSectionType, SongStatus } from "./types";

export function formatINR(amountMinor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const SECTION_LABELS: Record<LyricSectionType, string> = {
  intro: "Intro",
  verse: "Verse",
  pre_chorus: "Pre-chorus",
  chorus: "Chorus",
  bridge: "Bridge",
  outro: "Outro",
};

export function sectionLabel(content: LyricsContent, index: number): string {
  const section = content.sections[index];
  const base = SECTION_LABELS[section.type];
  if (section.type !== "verse" && section.type !== "chorus") return base;
  const ordinal = content.sections
    .slice(0, index + 1)
    .filter((s) => s.type === section.type).length;
  const total = content.sections.filter((s) => s.type === section.type).length;
  return total > 1 ? `${base} ${ordinal}` : base;
}

export function lyricsToText(content: LyricsContent): string {
  return content.sections
    .map((s, i) => `[${sectionLabel(content, i)}]\n${s.lines.join("\n")}`)
    .join("\n\n");
}

export const STATUS_META: Record<
  SongStatus,
  { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" }
> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  LYRICS_GENERATED: { label: "Lyrics ready", tone: "info" },
  AWAITING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  QUEUED: { label: "Queued", tone: "info" },
  GENERATING: { label: "Generating", tone: "info" },
  COMPLETED: { label: "Ready", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
};

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

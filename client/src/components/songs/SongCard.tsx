import Link from "next/link";
import { ChevronRight, Clock, Mic, Music2 } from "lucide-react";
import { formatDuration, formatRelative } from "@/lib/format";
import { GENRES, OCCASIONS, RELATIONSHIPS, VOCALS, labelFor } from "@/lib/options";
import type { Song } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { REQUIRE_PAYMENT } from "@/lib/api/http";

const OCCASION_ICON = Object.fromEntries(OCCASIONS.map((o) => [o.value, o.icon]));

export function SongCard({ song }: { song: Song }) {
  const audio = song.assets.find((a) => a.assetType === "audio");
  const OccasionIcon = OCCASION_ICON[song.occasion] ?? Music2;
  const href =
    song.status === "DRAFT" || song.status === "LYRICS_GENERATED"
      ? `/create?song=${song.id}`
      : song.status === "AWAITING_PAYMENT" && REQUIRE_PAYMENT
        ? `/checkout/${song.id}`
        : `/songs/${song.id}`;

  return (
    <Link
      href={href}
      className="card-hover group flex items-center gap-4 rounded-2xl border border-border bg-elevated p-4"
    >
      <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand transition-all duration-300 group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
        <OccasionIcon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold">{song.title ?? `Song for ${song.recipientName}`}</p>
          <StatusBadge status={song.status} />
        </div>
        <p className="mt-0.5 truncate text-sm text-fg-muted">
          For {song.recipientName} ({labelFor(RELATIONSHIPS, song.relationship)}) · {labelFor(GENRES, song.genre)}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
          <span className="inline-flex items-center gap-1">
            <Mic className="size-3" /> {labelFor(VOCALS, song.vocals)} voice
          </span>
          {audio?.durationSeconds ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" /> {formatDuration(audio.durationSeconds)}
            </span>
          ) : null}
          <span>{formatRelative(song.updatedAt)}</span>
        </div>
      </div>
      <ChevronRight className="size-5 shrink-0 text-fg-subtle transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

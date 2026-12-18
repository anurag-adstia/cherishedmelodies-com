"use client";

import { CheckCircle2, Coins, Loader2, Music2, Plus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { Button, LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/ui/StatTile";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { SongCard } from "@/components/songs/SongCard";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { MOCK_USER } from "@/lib/mock/data";
import { resetStore, useIsHydrated, useSongs } from "@/lib/store";
import type { Song } from "@/lib/types";

type Filter = "all" | "ready" | "progress" | "action" | "failed";

const FILTERS: { id: Filter; label: string; match: (s: Song) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "ready", label: "Ready", match: (s) => s.status === "COMPLETED" },
  { id: "progress", label: "In progress", match: (s) => s.status === "QUEUED" || s.status === "GENERATING" },
  {
    id: "action",
    label: "Needs action",
    match: (s) => s.status === "DRAFT" || s.status === "LYRICS_GENERATED" || s.status === "AWAITING_PAYMENT",
  },
  { id: "failed", label: "Failed", match: (s) => s.status === "FAILED" },
];

export function DashboardClient() {
  const hydrated = useIsHydrated();
  const songs = useSongs();
  const [filter, setFilter] = useState<Filter>("all");
  const [loaded, setLoaded] = useState(api.USE_MOCK_API);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteSong(pendingDelete.id);
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete this song.");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (api.USE_MOCK_API) return;
    let cancelled = false;
    api
      .listSongs()
      .then(() => !cancelled && setLoadError(null))
      .catch((err: unknown) => !cancelled && setLoadError(err instanceof Error ? err.message : "Could not load your songs."))
      .finally(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const sorted = songs.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const visible = sorted.filter(FILTERS.find((f) => f.id === filter)!.match);

  const ready = songs.filter((s) => s.status === "COMPLETED").length;
  const inProgress = songs.filter((s) => s.status === "QUEUED" || s.status === "GENERATING").length;

  return (
    <div>
      <PageHeader
        eyebrow={`Hi ${MOCK_USER.name.split(" ")[0]}`}
        title="My songs"
        description={`Member since ${formatDate(MOCK_USER.memberSince)}. Every song you create lives here, private by default.`}
        action={
          <LinkButton href="/create" icon={<Plus className="size-4" />}>
            New song
          </LinkButton>
        }
      />

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Total songs" value={hydrated && loaded ? songs.length : "–"} icon={<Music2 className="size-4" />} tone="brand" />
        <StatTile label="Ready to play" value={hydrated && loaded ? ready : "–"} icon={<CheckCircle2 className="size-4" />} tone="success" />
        <StatTile
          label="Generating"
          value={hydrated && loaded ? inProgress : "–"}
          icon={<Loader2 className={cn("size-4", inProgress > 0 && "animate-spin")} />}
          tone={inProgress > 0 ? "warning" : "neutral"}
        />
        <StatTile label="Song credits" value={MOCK_USER.credits} hint="Promotional credit" icon={<Coins className="size-4" />} />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          {FILTERS.map((f) => {
            const count = songs.filter(f.match).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  filter === f.id ? "bg-elevated text-fg shadow-sm" : "text-fg-muted hover:text-fg",
                )}
              >
                {f.label}
                {hydrated && f.id !== "all" && count > 0 ? <span className="ml-1.5 text-xs text-fg-subtle">{count}</span> : null}
              </button>
            );
          })}
        </div>
        {api.USE_MOCK_API ? (
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcw className="size-4" />}
            onClick={() => {
              if (window.confirm("Reset the demo data? Your locally created songs will be removed.")) resetStore();
            }}
          >
            Reset demo data
          </Button>
        ) : null}
      </div>

      {loadError ? (
        <div className="mt-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">{loadError}</div>
      ) : null}

      <div className="mt-4 space-y-3">
        {!hydrated || !loaded ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Music2 className="size-8" />}
            title={filter === "all" ? "No songs yet" : "Nothing here"}
            description={
              filter === "all"
                ? "Create your first personalized song. The lyrics preview is free."
                : "Try a different filter, or create a new song."
            }
            action={
              <LinkButton href="/create" icon={<Plus className="size-4" />}>
                Create a song
              </LinkButton>
            }
          />
        ) : (
          visible.map((song) => <SongCard key={song.id} song={song} onDelete={setPendingDelete} />)
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete “${pendingDelete?.title ?? `Song for ${pendingDelete?.recipientName ?? ""}`}”?`}
        description={
          pendingDelete?.status === "COMPLETED"
            ? "The lyrics and the generated audio will be removed permanently. This cannot be undone."
            : "The draft and its lyrics will be removed permanently. This cannot be undone."
        }
        confirmLabel="Delete song"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (deleting) return;
          setPendingDelete(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}

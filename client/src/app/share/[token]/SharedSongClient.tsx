"use client";

import { Music2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { AudioPlayer } from "@/components/songs/AudioPlayer";
import { LyricsView } from "@/components/songs/LyricsView";
import { GENRES, VOCALS, labelFor } from "@/lib/options";
import type { Genre, VocalPreference } from "@/lib/types";
import * as api from "@/lib/api";
import { BRAND } from "@/lib/brand";

export function SharedSongClient({ token }: { token: string }) {
  const [shared, setShared] = useState<api.SharedSong | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    let cancelled = false;
    api
      .getShared(token)
      .then((s) => {
        if (cancelled) return;
        setShared(s);
        setState("ready");
      })
      .catch(() => !cancelled && setState("missing"));
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state === "loading") return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  if (state === "missing" || !shared) {
    return (
      <EmptyState
        icon={<Music2 className="size-8" />}
        title="This link isn't active"
        description="The song may be private again, or the link may be incorrect."
        action={<LinkButton href="/">Make your own song</LinkButton>}
      />
    );
  }

  const title = shared.title ?? shared.lyrics?.title ?? "A song for you";

  return (
    <div className="animate-fade-up">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          {shared.senderName} made a song for {shared.recipientName}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-fg-muted">
          {labelFor(GENRES, shared.genre as Genre)} · {labelFor(VOCALS, shared.vocals as VocalPreference)} voice
        </p>
      </div>

      {shared.audio ? (
        <div className="mt-8">
          <AudioPlayer src={shared.audio.url} title={title} subtitle={`From ${shared.senderName}`} />
        </div>
      ) : null}

      {shared.lyrics ? (
        <div className="mt-8 rounded-2xl border border-border bg-elevated px-6 py-8 sm:px-10">
          <LyricsView content={shared.lyrics} className="mx-auto max-w-md text-center" />
        </div>
      ) : null}

      <div className="mt-10 rounded-2xl border border-border bg-elevated p-6 text-center">
        <Sparkles className="mx-auto size-6 text-brand" />
        <h2 className="mt-2 text-lg font-semibold">Someone in your life deserves a song too</h2>
        <p className="mt-1 text-sm text-fg-muted">Share a story on {BRAND.domain}, preview the lyrics for free, and hear it sung in minutes.</p>
        <LinkButton href="/create" className="mt-5">
          Create your own
        </LinkButton>
      </div>
    </div>
  );
}

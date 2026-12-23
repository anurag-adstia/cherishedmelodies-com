"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Song progress and player. Two ways in:
 *   ?song=<id>     the buyer, straight from the form (guest token saved by song-form.js)
 *   ?share=<token> the email link or a shared link (public, read-only)
 */

type Section = { type: string; lines: string[] };
type Lyrics = { title: string; sections: Section[] };

interface View {
  title: string;
  recipientName: string;
  senderName: string;
  status: string;
  stage: string | null;
  audioUrl: string | null;
  lyrics: Lyrics | null;
}

const TOKEN_PREFIX = "cm_song_token_";
const POLL_MS = 4000;
const STAGES = [
  { key: "preparing", label: "Getting everything ready" },
  { key: "composing", label: "Composing the music" },
  { key: "vocals", label: "Recording the vocals" },
  { key: "finalizing", label: "Adding the final touches" },
];
const LABELS: Record<string, string> = { intro: "Intro", verse: "Verse", pre_chorus: "Pre-Chorus", chorus: "Chorus", bridge: "Bridge", outro: "Outro" };

async function api<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || "Something went wrong. Please try again.");
  return data as T;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- API payloads */
function fromSong(song: any): View {
  const approved = song.lyrics?.find((l: any) => l.approved) ?? song.lyrics?.at(-1);
  const job = song.jobs?.at(-1);
  const audio = song.assets?.filter((a: any) => a.assetType === "audio").at(-1);
  return {
    title: song.title || approved?.content?.title || `A Song for ${song.recipientName}`,
    recipientName: song.recipientName,
    senderName: song.senderName,
    status: song.status,
    stage: job?.stage ?? null,
    audioUrl: audio?.url ?? null,
    lyrics: approved?.content ?? null,
  };
}

function fromShare(share: any): View {
  return {
    title: share.title || `A Song for ${share.recipientName}`,
    recipientName: share.recipientName,
    senderName: share.senderName,
    status: "COMPLETED",
    stage: "done",
    audioUrl: share.audio?.url ?? null,
    lyrics: share.lyrics ?? null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function LyricsBlock({ lyrics }: { lyrics: Lyrics }) {
  let verse = 0;
  return (
    <div className="cm-preview-lyrics">
      {lyrics.sections.map((s, i) => {
        const label = s.type === "verse" ? `Verse ${++verse}` : LABELS[s.type] ?? "Verse";
        return (
          <div key={i} className="cm-preview-lyrics-section">
            <div className="cm-preview-lyrics-label">{label}</div>
            {s.lines.map((line, j) => (
              <p key={j}>{line}</p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default function SongPreview({ landerHref, quizHref }: { landerHref: string; quizHref: string }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const owner = useRef<{ id: string; token: string } | null>(null);

  const load = useCallback(async () => {
    const q = new URLSearchParams(window.location.search);
    const share = q.get("share");
    const id = q.get("song");
    try {
      if (share) {
        setView(fromShare(await api(`/api/share/${encodeURIComponent(share)}`)));
        return "done";
      }
      const token = id ? window.localStorage.getItem(TOKEN_PREFIX + id) : null;
      if (!id || !token) {
        setError("We couldn't find this song on this device. Use the link in your email to listen to it.");
        return "done";
      }
      owner.current = { id, token };
      setIsOwner(true);
      const v = fromSong(await api(`/api/songs/${encodeURIComponent(id)}`, {}, token));
      setView(v);
      setError(null);
      return v.status === "COMPLETED" || v.status === "FAILED" ? "done" : "poll";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return share ? "done" : "poll";
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const tick = async () => {
      const next = await load();
      if (!stopped && next === "poll") timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [load]);

  async function retry() {
    if (!owner.current) return;
    setBusy(true);
    try {
      await api(`/api/songs/${owner.current.id}/retry`, { method: "POST", body: "{}" }, owner.current.token);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  async function download() {
    if (!owner.current) return;
    try {
      const { url } = await api<{ url: string }>(`/api/songs/${owner.current.id}/download`, {}, owner.current.token);
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  async function copyShareLink() {
    if (!owner.current) return;
    try {
      const { shareToken } = await api<{ shareToken: string }>(
        `/api/songs/${owner.current.id}/share`,
        { method: "POST", body: JSON.stringify({ enabled: true }) },
        owner.current.token,
      );
      const link = `${window.location.origin}${window.location.pathname}?share=${shareToken}`;
      await navigator.clipboard?.writeText(link).catch(() => undefined);
      setNotice(`Link copied: ${link}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  if (!view) {
    return (
      <div className="cm-text-page cm-preview">
        {error ? (
          <>
            <h1>Your song</h1>
            <p>{error}</p>
            <Link className="cm-text-cta" href={quizHref}>
              Create a song
            </Link>
          </>
        ) : (
          <p className="cm-preview-muted">Loading your song…</p>
        )}
      </div>
    );
  }

  const done = view.status === "COMPLETED";
  const failed = view.status === "FAILED";
  const stageIndex = Math.max(0, STAGES.findIndex((s) => s.key === view.stage));

  return (
    <div className="cm-text-page cm-preview">
      {done ? (
        <>
          <h1>{view.title}</h1>
          <p className="cm-preview-muted">
            A song for {view.recipientName}
            {view.senderName ? `, from ${view.senderName}` : ""}
          </p>
          {view.audioUrl && <audio className="cm-preview-audio" controls preload="metadata" src={view.audioUrl} />}
          <div className="cm-preview-actions">
            {isOwner ? (
              <>
                <button type="button" className="cm-text-cta" onClick={download}>
                  Download
                </button>
                <button type="button" className="cm-text-cta cm-preview-secondary" onClick={copyShareLink}>
                  Copy share link
                </button>
              </>
            ) : (
              view.audioUrl && (
                <a className="cm-text-cta" href={view.audioUrl} download>
                  Download
                </a>
              )
            )}
          </div>
          {notice && <p className="cm-preview-notice">{notice}</p>}
        </>
      ) : failed ? (
        <>
          <h1>We hit a snag making your song</h1>
          <p>Sorry about that. You can try again for free; your lyrics are saved.</p>
          <button type="button" className="cm-text-cta" onClick={retry} disabled={busy}>
            {busy ? "Starting…" : "Try again"}
          </button>
        </>
      ) : (
        <>
          <h1>Your song is on its way 🎵</h1>
          <p>
            We&apos;re producing {view.title ? <strong>{view.title}</strong> : "your song"} for {view.recipientName} now. This usually takes a few
            minutes. You can keep this page open, and we&apos;ll also email you the moment it&apos;s ready.
          </p>
          <ol className="cm-preview-stages">
            {STAGES.map((s, i) => (
              <li key={s.key} className={i < stageIndex ? "is-done" : i === stageIndex ? "is-active" : ""}>
                {s.label}
              </li>
            ))}
          </ol>
        </>
      )}
      {error && <p className="cm-preview-error">{error}</p>}
      {view.lyrics && (
        <details className="cm-preview-lyrics-wrap" open={done}>
          <summary>Lyrics</summary>
          <LyricsBlock lyrics={view.lyrics} />
        </details>
      )}
      <p>
        <Link href={landerHref}>Back to home</Link>
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * The bought song (?songOrderId=<id>): full audio, download, lyrics, and the
 * extras from checkout (printable lyrics, second version).
 */

type Section = { type: string; lines: string[] };
type Lyrics = { title: string; sections: Section[] };
type Audio = { label: string; url: string; downloadUrl: string };

interface Order {
  title: string;
  recipientName: string;
  senderName: string;
  includeLyricsPdf: boolean;
  lyrics: Lyrics | null;
  audios: Audio[];
  secondVersionPending: boolean;
}

const POLL_MS = 5000;
const LABELS: Record<string, string> = { intro: "Intro", verse: "Verse", pre_chorus: "Pre-Chorus", chorus: "Chorus", bridge: "Bridge", outro: "Outro" };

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

export default function SongPage({ landerHref, quizHref }: { landerHref: string; quizHref: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const id = new URLSearchParams(window.location.search).get("songOrderId");
    const load = async () => {
      if (!id) {
        setError("This link is missing some information. Use the link in your email to open your song.");
        return;
      }
      try {
        const res = await fetch(`/api/order/${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error("We couldn't find your order. Use the link in your email, or reply to it and we'll help.");
        const data = (await res.json()) as Order;
        setOrder(data);
        if (data.secondVersionPending && !stopped) timer = setTimeout(load, POLL_MS);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    };
    load();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!order) {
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

  return (
    <div className="cm-text-page cm-preview">
      <p className="cm-preview-thanks cm-no-print">Thank you for your order! 💝</p>
      <h1>{order.title}</h1>
      <p className="cm-preview-muted">
        A song for {order.recipientName}
        {order.senderName ? `, from ${order.senderName}` : ""}
      </p>
      {order.audios.map((a) => (
        <div key={a.label} className="cm-song-version cm-no-print">
          {order.audios.length > 1 && <p className="cm-song-version-label">{a.label}</p>}
          <audio className="cm-preview-audio" controls preload="metadata" src={a.url} />
          <div className="cm-preview-actions">
            <a className="cm-text-cta" href={a.downloadUrl}>
              Download{order.audios.length > 1 ? ` ${a.label.toLowerCase()}` : ""}
            </a>
          </div>
        </div>
      ))}
      {order.secondVersionPending && (
        <p className="cm-preview-muted cm-no-print">Your second version is being made. It will appear here, and we&apos;ll email you too.</p>
      )}
      {order.includeLyricsPdf && order.lyrics && (
        <div className="cm-preview-actions cm-no-print">
          <button type="button" className="cm-text-cta cm-preview-secondary" onClick={() => window.print()}>
            Lyrics PDF (print or save)
          </button>
        </div>
      )}
      {order.lyrics && (
        <details className="cm-preview-lyrics-wrap" open>
          <summary>Lyrics</summary>
          <LyricsBlock lyrics={order.lyrics} />
        </details>
      )}
      <p className="cm-no-print">
        <Link href={landerHref}>Back to home</Link>
      </p>
    </div>
  );
}

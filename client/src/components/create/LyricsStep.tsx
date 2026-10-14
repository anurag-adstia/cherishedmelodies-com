"use client";

import { AlertTriangle, Check, Clock3, History, Pencil, RefreshCw, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Field";
import { LyricsEditor } from "@/components/songs/LyricsEditor";
import { LyricsView } from "@/components/songs/LyricsView";
import { formatDateTime, formatDuration } from "@/lib/format";
import { LYRIC_PLANS, MAX_SONG_SECONDS, countLines, estimateDurationSeconds, maxLinesFor } from "@/lib/lyricsBudget";
import { GENRES, LANGUAGES, RELATIONSHIPS, VOCALS, labelFor } from "@/lib/options";
import type { LyricsContent, LyricsVersion, Song } from "@/lib/types";

const WRITING_MESSAGES = [
  "Reading your story…",
  "Finding the chorus…",
  "Working the memory into verse two…",
  "Making every line singable…",
];

export function LyricsWriting() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % WRITING_MESSAGES.length), 900);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Sparkles className="size-6 animate-pulse" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Writing your lyrics</h2>
      <p className="mt-1 text-sm text-fg-muted">{WRITING_MESSAGES[i]}</p>
      <div className="mt-8 w-full max-w-md space-y-3">
        {[90, 70, 85, 60].map((w, idx) => (
          <div key={idx} className="h-3 animate-pulse rounded-full bg-muted" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export function LyricsStep({
  song,
  version,
  busy,
  onSelectVersion,
  onSave,
  onRewrite,
  onApprove,
}: {
  song: Song;
  version: LyricsVersion;
  busy: boolean;
  onSelectVersion: (v: number) => void;
  onSave: (content: LyricsContent) => Promise<void>;
  onRewrite: (note: string) => Promise<void>;
  onApprove: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<LyricsContent>(version.content);
  const [rewriteOpen, setRewriteOpen] = useState(false);
  const [note, setNote] = useState("");

  const startEdit = () => {
    setDraft(version.content);
    setEditing(true);
  };

  const save = async () => {
    try {
      await onSave(draft);
      setEditing(false);
    } catch {
      // The wizard shows the error; keep the editor open so nothing is lost.
    }
  };

  const rewrite = async () => {
    setRewriteOpen(false);
    const n = note.trim();
    setNote("");
    await onRewrite(n);
  };

  const revisionsUsed = song.lyrics.length - 1;

  // Length budget: estimate the sung length of whatever is on screen.
  const shown = editing ? draft : version.content;
  const estimate = estimateDurationSeconds(shown);
  const cap = Math.min(LYRIC_PLANS[song.duration].maxSeconds, MAX_SONG_SECONDS);
  const overCap = estimate > cap;
  const lines = countLines(shown);
  const lineBudget = maxLinesFor(song.duration);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Preview your lyrics</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Check names and details, edit any line, or ask for a rewrite. Nothing is charged until you approve.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge>{labelFor(RELATIONSHIPS, song.relationship)}</Badge>
          <Badge>{labelFor(GENRES, song.genre)}</Badge>
          <Badge>{labelFor(VOCALS, song.vocals)} voice</Badge>
          <Badge>{labelFor(LANGUAGES, song.language)}</Badge>
        </div>
      </div>

      {song.lyrics.length > 1 ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
            <History className="size-3.5" /> Versions
          </span>
          {song.lyrics.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVersion(v.version)}
              disabled={editing || busy}
              className={
                v.version === version.version
                  ? "rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white"
                  : "rounded-full bg-muted px-3 py-1 text-xs font-medium text-fg-muted hover:bg-border"
              }
              title={v.note ? `Rewrite note: ${v.note}` : formatDateTime(v.createdAt)}
            >
              v{v.version}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-6 rounded-2xl border border-border bg-elevated">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="min-w-0">
            {!editing ? <p className="truncate text-lg font-semibold">{version.content.title}</p> : <p className="text-sm text-fg-muted">Editing version {version.version}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {editing ? (
              <>
                <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => setEditing(false)} disabled={busy}>
                  Cancel
                </Button>
                <Button size="sm" icon={<Check className="size-4" />} onClick={save} loading={busy}>
                  Save changes
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" icon={<Pencil className="size-4" />} onClick={startEdit} disabled={busy}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<RefreshCw className="size-4" />}
                  onClick={() => setRewriteOpen((o) => !o)}
                  disabled={busy}
                >
                  Rewrite
                </Button>
              </>
            )}
          </div>
        </div>

        {rewriteOpen && !editing ? (
          <div className="border-b border-border bg-muted/40 px-5 py-4">
            <label htmlFor="rewrite-note" className="text-sm font-medium">
              What should change?
            </label>
            <Textarea
              id="rewrite-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mention the college fest in the chorus, and make it a little less sad."
              rows={2}
              className="mt-2 min-h-0"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-fg-muted">
                {revisionsUsed === 0 ? "One rewrite is included with your song." : `${revisionsUsed} rewrite${revisionsUsed === 1 ? "" : "s"} used. Extra rewrites are free in this prototype.`}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setRewriteOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={rewrite} loading={busy} icon={<Sparkles className="size-4" />}>
                  Rewrite lyrics
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-2.5 text-xs",
            overCap ? "bg-danger-soft text-danger" : "bg-muted/40 text-fg-muted",
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            {overCap ? <AlertTriangle className="size-3.5" /> : <Clock3 className="size-3.5" />}
            Estimated length <strong className="font-semibold">{formatDuration(estimate)}</strong> · max {formatDuration(cap)}
          </span>
          <span>
            {lines} sung lines · budget {lineBudget}
          </span>
        </div>
        {overCap ? (
          <p className="border-b border-border px-5 py-2.5 text-xs text-danger">
            These lyrics would run past the {formatDuration(cap)} limit. Trim a few lines (or ask for a rewrite) before approving.
          </p>
        ) : null}

        <div className="px-5 py-6">
          {editing ? <LyricsEditor content={draft} onChange={setDraft} disabled={busy} /> : <LyricsView content={version.content} />}
        </div>
      </div>

      {!editing ? (
        <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <p className="text-xs text-fg-subtle sm:mr-auto">
            {overCap
              ? "Shorten the lyrics to approve."
              : `Approving locks version ${version.version} as the lyrics that will be sung.`}
          </p>
          <Button size="lg" onClick={onApprove} loading={busy} disabled={overCap} icon={<Check className="size-4" />}>
            Approve lyrics &amp; continue
          </Button>
        </div>
      ) : null}
    </div>
  );
}

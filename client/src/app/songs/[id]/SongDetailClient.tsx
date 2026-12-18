"use client";

import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Flag,
  Link2,
  RefreshCw,
  Share2,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AudioPlayer } from "@/components/songs/AudioPlayer";
import { GenerationProgress } from "@/components/songs/GenerationProgress";
import { LyricsView } from "@/components/songs/LyricsView";
import { StatusBadge } from "@/components/songs/StatusBadge";
import { formatBytes, formatDate, formatDateTime, formatDuration, formatINR, lyricsToText } from "@/lib/format";
import * as api from "@/lib/api";
import { DURATIONS, GENRES, LANGUAGES, PLANS, RELATIONSHIPS, VOCALS, labelFor } from "@/lib/options";
import { useIsHydrated, useSong } from "@/lib/store";

export function SongDetailClient({ songId }: { songId: string }) {
  const hydrated = useIsHydrated();
  const song = useSong(songId);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [reported, setReported] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loaded, setLoaded] = useState(api.USE_MOCK_API);
  const inFlight = song ? api.isInFlight(song) : false;

  // Fetch the song from the server, and keep polling while audio is being generated.
  useEffect(() => {
    if (api.USE_MOCK_API) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const fresh = await api.getSong(songId, controller.signal);
        setLoadError(null);
        if (api.isInFlight(fresh)) timer = setTimeout(tick, 2500);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setLoadError(err instanceof Error ? err.message : "Could not load this song.");
      } finally {
        setLoaded(true);
      }
    };
    void tick();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [songId, inFlight]);

  if (!hydrated || (!loaded && !song)) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  if (!song) {
    return (
      <EmptyState
        title={loadError ? "Could not load this song" : "We couldn't find that song"}
        description={loadError ?? "It may have been deleted, or the link is incorrect."}
        action={<LinkButton href="/dashboard">Go to my songs</LinkButton>}
      />
    );
  }

  const lyrics = api.approvedLyrics(song) ?? api.latestLyrics(song);
  const job = api.currentJob(song);
  const audio = api.audioAsset(song);
  const plan = PLANS.find((p) => p.id === api.paidPlan(song));
  const title = song.title ?? lyrics?.content.title ?? `Song for ${song.recipientName}`;

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  const toggleShare = () => run("share", () => api.setSharing(song.id, !song.shareToken));

  const copyShare = async () => {
    if (!song.shareToken) return;
    const url = `${window.location.origin}/share/${song.shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const copyLyrics = async () => {
    if (!lyrics) return;
    try {
      await navigator.clipboard.writeText(`${lyrics.content.title}\n\n${lyricsToText(lyrics.content)}`);
    } catch {
      // ignore
    }
  };

  const remove = async () => {
    setBusy("delete");
    setActionError(null);
    try {
      await api.deleteSong(song.id);
      router.push("/dashboard");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete this song.");
      setBusy(null);
    }
  };

  // ---- Pre-generation states ----
  if (song.status === "DRAFT" || song.status === "LYRICS_GENERATED") {
    return (
      <EmptyState
        title="This song isn&apos;t finished yet"
        description="Pick up where you left off: review the lyrics and approve them to continue."
        action={<LinkButton href={`/create?song=${song.id}`}>Continue creating</LinkButton>}
      />
    );
  }

  if (song.status === "AWAITING_PAYMENT") {
    return (
      <EmptyState
        title="Lyrics approved. Ready to compose."
        description={api.REQUIRE_PAYMENT ? "Complete payment and we will start generating the audio right away." : "Start the audio generation whenever you are ready."}
        action={
          api.REQUIRE_PAYMENT ? (
            <LinkButton href={`/checkout/${song.id}`}>Go to checkout</LinkButton>
          ) : (
            <Button onClick={() => run("generate", () => api.startGeneration(song.id))} loading={busy === "generate"} icon={<RefreshCw className="size-4" />}>
              Generate the song
            </Button>
          )
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={song.status} />
            {plan ? <Badge tone="brand">{plan.name}</Badge> : null}
          </div>
          <h1 className="mt-2 truncate text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-fg-muted">
            For {song.recipientName} · {labelFor(RELATIONSHIPS, song.relationship)} · created {formatDate(song.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" size="sm" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)} loading={busy === "delete"}>
            Delete
          </Button>
          <ConfirmDialog
            open={confirmDelete}
            title={`Delete “${title}”?`}
            description={
              song.status === "COMPLETED"
                ? "The lyrics and the generated audio will be removed permanently. This cannot be undone."
                : "The song and its lyrics will be removed permanently. This cannot be undone."
            }
            confirmLabel="Delete song"
            busy={busy === "delete"}
            error={busy === "delete" ? null : actionError}
            onConfirm={remove}
            onCancel={() => busy !== "delete" && setConfirmDelete(false)}
          />
        </div>
      </div>

      {actionError ? (
        <div className="mb-6 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">{actionError}</div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {(song.status === "QUEUED" || song.status === "GENERATING") && job ? (
            <GenerationProgress job={job} recipientName={song.recipientName} />
          ) : null}

          {song.status === "FAILED" && job ? (
            <div className="rounded-2xl border border-danger/30 bg-danger-soft/60 p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger text-white">
                  <AlertTriangle className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">Generation didn&apos;t finish</h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    {job.errorMessage ?? "The music provider returned an error."}{" "}
                    {job.errorCode ? <span className="font-mono text-xs">({job.errorCode})</span> : null}
                  </p>
                  <p className="mt-2 text-sm text-fg-muted">
                    {api.REQUIRE_PAYMENT ? "You have already paid, so retrying is free. If it fails again we will refund you automatically." : "Retrying is free. If it keeps failing, let us know."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button icon={<RefreshCw className="size-4" />} onClick={() => run("retry", () => api.retryFailed(song.id))} loading={busy === "retry"}>
                      Retry generation
                    </Button>
                    <Button variant="outline" onClick={() => setReported(true)} disabled={reported} icon={<Flag className="size-4" />}>
                      {reported ? "Reported to support" : "Report a problem"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {song.status === "COMPLETED" && audio ? (
            <>
              <AudioPlayer src={audio.url} title={title} subtitle={`For ${song.recipientName}, from ${song.senderName}`} />

              <div className="flex flex-wrap gap-2">
                <LinkButton href={audio.url} target="_blank" rel="noopener" icon={<Download className="size-4" />}>
                  Download MP3
                </LinkButton>
                <Button
                  variant="outline"
                  icon={song.shareToken ? <Check className="size-4 text-success" /> : <Share2 className="size-4" />}
                  onClick={toggleShare}
                  loading={busy === "share"}
                >
                  {song.shareToken ? "Sharing on" : "Share"}
                </Button>
                {song.shareToken ? (
                  <Button variant="outline" icon={copied ? <Check className="size-4 text-success" /> : <Link2 className="size-4" />} onClick={copyShare}>
                    {copied ? "Link copied" : "Copy link"}
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  icon={<RefreshCw className="size-4" />}
                  onClick={() => {
                    const free = !api.REQUIRE_PAYMENT || (plan?.id === "premium" && song.assets.length < 2);
                    const ok = free ? true : window.confirm(`Generate a new audio version for ${formatINR(14900)}?`);
                    if (ok) void run("regen", () => api.regenerateSong(song.id));
                  }}
                  loading={busy === "regen"}
                >
                  New audio version
                </Button>
              </div>

              {song.shareToken ? (
                <p className="rounded-xl bg-muted px-4 py-3 text-xs text-fg-muted">
                  Anyone with the link can listen and read the lyrics. Your story details are not shown. Turn sharing off anytime.
                </p>
              ) : (
                <p className="rounded-xl bg-muted px-4 py-3 text-xs text-fg-muted">
                  This song is private. Only you can see it until you turn on sharing.
                </p>
              )}
            </>
          ) : null}

          {lyrics ? (
            <section className="rounded-2xl border border-border bg-elevated">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <h2 className="text-sm font-semibold">Lyrics · v{lyrics.version}</h2>
                <Button variant="ghost" size="sm" icon={<Copy className="size-4" />} onClick={copyLyrics}>
                  Copy
                </Button>
              </div>
              <div className="px-5 py-6">
                <LyricsView content={lyrics.content} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-border bg-elevated p-5">
            <h2 className="text-sm font-semibold">Song details</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <Detail label="For" value={`${song.recipientName} · ${labelFor(RELATIONSHIPS, song.relationship)}`} />
              <Detail label="Genre" value={labelFor(GENRES, song.genre)} />
              <Detail label="Voice" value={labelFor(VOCALS, song.vocals)} />
              <Detail label="Language" value={labelFor(LANGUAGES, song.language)} />
              <Detail label="Length" value={labelFor(DURATIONS, song.duration)} />
              {audio?.durationSeconds ? <Detail label="Audio" value={`${formatDuration(audio.durationSeconds)} · ${formatBytes(audio.sizeBytes)}`} /> : null}
            </dl>
          </div>

          {song.assets.length > 1 ? (
            <div className="rounded-2xl border border-border bg-elevated p-5">
              <h2 className="text-sm font-semibold">Audio versions</h2>
              <ul className="mt-3 space-y-2">
                {song.assets
                  .filter((a) => a.assetType === "audio")
                  .map((a, i) => (
                    <li key={a.id} className="flex items-center justify-between text-sm">
                      <span>Version {i + 1}</span>
                      <a className="text-xs font-medium text-brand hover:underline" href={a.url} target="_blank" rel="noopener">
                        Open
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-2xl border border-border bg-elevated p-5">
            <h2 className="text-sm font-semibold">Activity</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {song.jobs
                .slice()
                .reverse()
                .map((j) => (
                  <li key={j.id} className="flex gap-3">
                    <span
                      className={
                        j.status === "COMPLETED"
                          ? "mt-1.5 size-2 shrink-0 rounded-full bg-success"
                          : j.status === "FAILED"
                            ? "mt-1.5 size-2 shrink-0 rounded-full bg-danger"
                            : "mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-info"
                      }
                    />
                    <div>
                      <p className="font-medium">
                        Generation attempt {j.attempt} ·{" "}
                        <span className="font-normal text-fg-muted">{j.status.toLowerCase()}</span>
                      </p>
                      <p className="text-xs text-fg-subtle">{formatDateTime(j.completedAt ?? j.startedAt ?? j.createdAt)}</p>
                    </div>
                  </li>
                ))}
              {song.payments
                .filter((p) => p.status === "PAID")
                .map((p) => (
                  <li key={p.id} className="flex gap-3">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-success" />
                    <div>
                      <p className="font-medium">
                        Paid {formatINR(p.amountMinor)} <span className="font-normal text-fg-muted">via Razorpay</span>
                      </p>
                      <p className="text-xs text-fg-subtle">{formatDateTime(p.createdAt)}</p>
                    </div>
                  </li>
                ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

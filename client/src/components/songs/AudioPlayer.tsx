"use client";

import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { Equalizer } from "@/components/ui/Equalizer";
import { Waveform } from "@/components/fx/Waveform";

export function AudioPlayer({
  src,
  title,
  subtitle,
  compact,
  className,
}: {
  src: string;
  title: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setTime(audio.currentTime);
    const onMeta = () => {
      setDuration(audio.duration || 0);
      setLoading(false);
    };
    const onEnd = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onError = () => {
      setError(true);
      setLoading(false);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
    };
  }, [src]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setError(true));
    else audio.pause();
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setTime(value);
  };

  const restart = () => seek(0);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  };

  const progress = duration ? (time / duration) * 100 : 0;

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-gradient-to-br from-brand-soft/60 to-accent-soft/40",
        compact ? "p-3" : "p-5",
        className,
      )}
    >
      <audio ref={audioRef} src={src} preload="metadata" />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          disabled={error}
          aria-label={playing ? "Pause" : "Play"}
          className={cn(
            "relative flex shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-md transition-transform hover:scale-105 active:scale-95 disabled:opacity-50",
            playing && "shadow-[0_0_0_6px_var(--brand-soft)]",
            compact ? "size-11" : "size-14",
          )}
        >
          {playing ? (
            <Pause className={compact ? "size-5" : "size-6"} fill="currentColor" />
          ) : (
            <Play className={cn("translate-x-0.5", compact ? "size-5" : "size-6")} fill="currentColor" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className={cn("truncate font-semibold", compact ? "text-sm" : "text-base")}>{title}</p>
              {subtitle ? <p className="truncate text-xs text-fg-muted">{subtitle}</p> : null}
            </div>
            <div className="flex items-center gap-1 text-brand">
              {playing ? <Equalizer /> : null}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-fg-muted">
              {formatDuration(time)}
            </span>
            <div className="relative flex-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border-strong/60">
                <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={time}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
            <span className="w-10 shrink-0 font-mono text-xs tabular-nums text-fg-muted">
              {error ? "--:--" : loading && !duration ? "…" : formatDuration(duration)}
            </span>
          </div>
        </div>

        {!compact ? (
          <div className="hidden shrink-0 items-center gap-1 sm:flex">
            <button type="button" onClick={restart} aria-label="Restart" className="rounded-lg p-2 text-fg-muted hover:bg-elevated hover:text-fg">
              <RotateCcw className="size-4" />
            </button>
            <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="rounded-lg p-2 text-fg-muted hover:bg-elevated hover:text-fg">
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </button>
          </div>
        ) : null}
      </div>
      {!compact && playing ? (
        <div className="mt-3 text-brand">
          <Waveform bars={56} height={28} />
        </div>
      ) : null}
      {error ? (
        <p className="mt-3 text-xs text-danger">The sample audio could not be loaded. Check your connection and try again.</p>
      ) : null}
    </div>
  );
}

"use client";

import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { GenerationJob, GenerationStage } from "@/lib/types";
import { Vinyl } from "@/components/fx/Vinyl";
import { Waveform } from "@/components/fx/Waveform";
import { FloatingNotes } from "@/components/fx/FloatingNotes";

const STEPS: { stage: GenerationStage; label: string; detail: string }[] = [
  { stage: "preparing", label: "Preparing your song", detail: "Packaging approved lyrics and style notes." },
  { stage: "composing", label: "Composing the music", detail: "Arranging melody, chords, and rhythm." },
  { stage: "vocals", label: "Generating vocals", detail: "Singing your lyrics in the chosen voice." },
  { stage: "finalizing", label: "Finalizing your audio", detail: "Mixing, mastering, and saving the file." },
  { stage: "done", label: "Your song is ready", detail: "" },
];

export function GenerationProgress({ job, recipientName }: { job: GenerationJob; recipientName: string }) {
  const currentIdx = job.status === "QUEUED" ? -1 : STEPS.findIndex((s) => s.stage === job.stage);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-elevated p-6 sm:p-8">
      <FloatingNotes count={5} />
      <div className="relative mb-6 flex flex-col items-center text-center">
        <div className="relative mb-5 flex size-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-brand-soft" style={{ animation: "ping-ring 2.2s ease-out infinite" }} />
          <Vinyl size={104} spinning={job.status !== "QUEUED"} />
        </div>
        <h2 className="text-xl font-semibold">Making a song for {recipientName}</h2>
        <p className="mt-1 max-w-sm text-sm text-fg-muted">
          This usually takes a minute or two. You can leave this page; we will keep working and your song will be waiting in
          your dashboard.
        </p>
        {job.attempt > 1 ? (
          <p className="mt-2 text-xs text-fg-subtle">Attempt {job.attempt}</p>
        ) : null}
      </div>

      <div className="mx-auto mb-6 max-w-md rounded-xl bg-muted/60 px-3 py-2">
        <Waveform bars={40} height={32} playing={job.status !== "QUEUED"} />
      </div>

      <ol className="relative mx-auto max-w-md space-y-1">
        {STEPS.slice(0, 4).map((step, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          return (
            <li
              key={step.stage}
              className={cn(
                "flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                active && "bg-brand-soft/60",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done ? "bg-success text-white" : active ? "bg-brand text-white" : "bg-muted text-fg-subtle",
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
              </span>
              <div className="min-w-0">
                <p className={cn("text-sm font-medium", !done && !active && "text-fg-subtle")}>{step.label}</p>
                {active ? <p className="text-xs text-fg-muted">{step.detail}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>

      {job.status === "QUEUED" ? (
        <p className="mt-5 text-center text-xs text-fg-subtle">Waiting for a worker to pick up your job…</p>
      ) : null}
    </div>
  );
}

"use client";

import { Heart } from "lucide-react";
import { useRef } from "react";
import { Textarea } from "@/components/ui/Field";
import { STORY_PROMPTS } from "@/lib/options";

export const STORY_MIN = 20;
export const STORY_MAX = 1500;

export function StoryStep({
  recipientName,
  story,
  error,
  onChange,
}: {
  recipientName: string;
  story: string;
  error?: string;
  onChange: (story: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const insertPrompt = (starter: string) => {
    const trimmed = story.trimEnd();
    const next = trimmed ? `${trimmed}\n${starter}` : starter;
    onChange(next);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  };

  return (
    <div>
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl">
          Tell us about <span className="text-brand">{recipientName || "them"}</span>
        </h2>
        <p className="mt-2 text-lg text-fg-muted">Tap a prompt below or write freely</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-fg-subtle">
          <Heart className="size-3.5 fill-brand text-brand" /> 10,000+ songs created
        </p>
      </div>

      <div className="mt-8">
        <Textarea
          ref={ref}
          id="story"
          value={story}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`I met ${recipientName || "her"} for the first time at the college fest.`}
          rows={7}
          maxLength={STORY_MAX + 50}
          className="rounded-2xl px-5 py-4 text-lg leading-relaxed"
        />
        <div className="mt-2 flex items-center justify-between text-xs">
          {error ? <p className="text-danger">{error}</p> : <span className="text-fg-subtle">Names, places, and small moments make the best lyrics.</span>}
          <span className="text-fg-subtle">
            {story.length}/{STORY_MAX}
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2.5">
        {STORY_PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => insertPrompt(p.starter)}
            className="cursor-pointer rounded-full border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-fg-muted transition-all hover:-translate-y-0.5 hover:border-brand hover:text-fg"
          >
            {p.label}
          </button>
        ))}
      </div>

      <p className="mt-6 text-center text-sm italic text-fg-subtle">
        &ldquo;My wife cried happy tears when she heard it.&rdquo; &mdash; James R.
      </p>
    </div>
  );
}

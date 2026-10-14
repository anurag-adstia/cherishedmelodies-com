"use client";

import { cn } from "@/lib/cn";
import { PillGroup } from "@/components/ui/Pill";
import { FUNNEL_LANGUAGES, GENRES, VOCALS } from "@/lib/options";
import type { Genre, Language, VocalPreference } from "@/lib/types";

export function GenreStep({
  recipientName,
  genre,
  vocals,
  language,
  error,
  onChange,
}: {
  recipientName: string;
  genre: Genre | null;
  vocals: VocalPreference;
  language: Language;
  error?: string;
  onChange: (patch: { genre?: Genre; vocals?: VocalPreference; language?: Language }) => void;
}) {
  return (
    <div>
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl">Choose a Genre</h2>
        <p className="mt-2 text-lg text-fg-muted">
          What style would <strong className="text-fg">{recipientName || "they"}</strong> love?
        </p>
      </div>

      <div className="mt-10">
        <PillGroup name="Genre" options={GENRES} value={genre} onChange={(genre) => onChange({ genre })} size="lg" />
        {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
      </div>

      <RadioRow
        legend="Voice preference"
        name="vocals"
        options={VOCALS}
        value={vocals}
        onChange={(vocals) => onChange({ vocals })}
      />

      <RadioRow
        legend="Language"
        name="language"
        options={FUNNEL_LANGUAGES}
        value={language}
        onChange={(language) => onChange({ language })}
      />
    </div>
  );
}

function RadioRow<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: T; label: string; description?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mt-6 rounded-2xl border border-border bg-elevated px-6 py-6 text-center">
      <legend className="mx-auto px-3 text-xs font-semibold uppercase tracking-wider">{legend}</legend>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <label key={opt.value} className="flex cursor-pointer items-center gap-2.5 text-lg font-medium" title={opt.description}>
              <input type="radio" name={name} value={opt.value} checked={selected} onChange={() => onChange(opt.value)} className="sr-only" />
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border-2 transition-all",
                  selected ? "border-brand" : "border-border-strong",
                )}
              >
                <span className={cn("size-3 rounded-full bg-fg transition-transform", selected ? "scale-100" : "scale-0")} />
              </span>
              {opt.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

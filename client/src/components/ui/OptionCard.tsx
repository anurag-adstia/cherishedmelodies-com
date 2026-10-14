"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Option } from "@/lib/options";

export function OptionGrid<T extends string>({
  options,
  value,
  onChange,
  columns = 3,
  compact,
  name,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4;
  compact?: boolean;
  name: string;
}) {
  const cols = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-4",
  }[columns];

  return (
    <div role="radiogroup" aria-label={name} className={cn("stagger is-visible grid gap-3", cols)}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative flex cursor-pointer flex-col items-start gap-1 rounded-xl border bg-elevated text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card",
              compact ? "px-3.5 py-3" : "p-4",
              selected
                ? "border-brand ring-2 ring-[var(--ring)]"
                : "border-border hover:border-border-strong hover:bg-muted",
            )}
          >
            {selected ? (
              <span className="absolute right-3 top-3 flex size-5 items-center justify-center rounded-full bg-brand text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : null}
            {opt.icon ? (
              <span
                className={cn(
                  "mb-1 flex items-center justify-center rounded-lg",
                  compact ? "size-8" : "size-10",
                  selected ? "bg-brand text-white" : "bg-brand-soft text-brand",
                )}
              >
                <opt.icon className={compact ? "size-4" : "size-5"} strokeWidth={2} />
              </span>
            ) : null}
            <span className="text-sm font-semibold pr-6">{opt.label}</span>
            {opt.description ? <span className="text-xs text-fg-muted leading-snug">{opt.description}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

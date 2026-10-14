"use client";

import { cn } from "@/lib/cn";
import type { Option } from "@/lib/options";

/** Rounded chip radio group, like the funnel's relationship and genre pickers. */
export function PillGroup<T extends string>({
  options,
  value,
  onChange,
  name,
  size = "md",
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  name: string;
  size?: "md" | "lg";
}) {
  return (
    <div role="radiogroup" aria-label={name} className="stagger is-visible flex flex-wrap gap-2.5">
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
              "inline-flex cursor-pointer items-center gap-2 rounded-full border font-semibold transition-all duration-200",
              size === "lg" ? "px-6 py-3 text-base" : "px-5 py-2.5 text-sm",
              selected
                ? "border-fg bg-fg text-bg shadow-[0_0_0_4px_var(--brand-soft)]"
                : "border-border-strong bg-elevated text-fg-muted hover:-translate-y-0.5 hover:border-brand hover:text-fg",
            )}
          >
            {opt.icon ? <opt.icon className="size-4" /> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

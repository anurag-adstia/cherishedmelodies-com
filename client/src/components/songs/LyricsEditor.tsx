"use client";

import { cn } from "@/lib/cn";
import { sectionLabel } from "@/lib/format";
import type { LyricsContent } from "@/lib/types";
import { Input, Textarea } from "@/components/ui/Field";

export function LyricsEditor({
  content,
  onChange,
  disabled,
}: {
  content: LyricsContent;
  onChange: (next: LyricsContent) => void;
  disabled?: boolean;
}) {
  const setLines = (index: number, text: string) => {
    const sections = content.sections.map((s, i) => (i === index ? { ...s, lines: text.split("\n") } : s));
    onChange({ ...content, sections });
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="lyrics-title" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Title
        </label>
        <Input
          id="lyrics-title"
          value={content.title}
          disabled={disabled}
          onChange={(e) => onChange({ ...content, title: e.target.value })}
          className="text-base font-semibold"
        />
      </div>
      {content.sections.map((section, i) => (
        <div key={i}>
          <label
            htmlFor={`section-${i}`}
            className={cn(
              "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider",
              section.type === "chorus" ? "text-brand" : "text-fg-subtle",
            )}
          >
            {sectionLabel(content, i)}
          </label>
          <Textarea
            id={`section-${i}`}
            value={section.lines.join("\n")}
            disabled={disabled}
            rows={Math.max(2, section.lines.length)}
            onChange={(e) => setLines(i, e.target.value)}
            className="min-h-0 font-normal leading-relaxed"
            spellCheck={false}
          />
        </div>
      ))}
    </div>
  );
}

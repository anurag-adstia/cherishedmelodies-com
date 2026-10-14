import { cn } from "@/lib/cn";
import { sectionLabel } from "@/lib/format";
import type { LyricsContent } from "@/lib/types";

export function LyricsView({ content, className }: { content: LyricsContent; className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {content.sections.map((section, i) => (
        <div key={i}>
          <p
            className={cn(
              "mb-1.5 text-[11px] font-semibold uppercase tracking-wider",
              section.type === "chorus" ? "text-brand" : "text-fg-subtle",
            )}
          >
            {sectionLabel(content, i)}
          </p>
          <div className={cn("space-y-0.5 leading-relaxed", section.type === "chorus" && "font-medium")}>
            {section.lines.map((line, j) => (
              <p key={j} className={section.type === "intro" || section.type === "outro" ? "italic text-fg-muted" : undefined}>
                {line}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

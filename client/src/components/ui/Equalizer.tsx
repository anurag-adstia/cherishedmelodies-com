import { cn } from "@/lib/cn";

export function Equalizer({ className, bars = 5, playing = true }: { className?: string; bars?: number; playing?: boolean }) {
  return (
    <span className={cn("inline-flex h-4 items-end gap-0.5", className)} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn("w-0.5 flex-1 rounded-sm bg-current", playing && "eq-bar")}
          style={{ height: "100%", animationDelay: `${i * 0.12}s`, transform: playing ? undefined : "scaleY(0.3)" }}
        />
      ))}
    </span>
  );
}

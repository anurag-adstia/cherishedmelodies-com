import { Clock3 } from "lucide-react";

export function FunnelProgress({ step, total, label }: { step: number; total: number; label?: string }) {
  const pct = Math.round((step / total) * 100);
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="font-semibold">{label ?? (step >= total ? "Final step" : `Step ${step} of ${total}`)}</span>
        <span className="inline-flex items-center gap-1 text-fg-muted">
          <Clock3 className="size-3.5" /> Takes ~2 min
        </span>
      </div>
    </div>
  );
}

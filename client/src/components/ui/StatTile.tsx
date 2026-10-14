import type { ReactNode } from "react";
import { CountUp } from "@/components/fx/CountUp";
import { cn } from "@/lib/cn";

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "neutral",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "neutral" | "brand" | "success" | "danger" | "warning";
  className?: string;
}) {
  const iconTone = {
    neutral: "bg-muted text-fg-muted",
    brand: "bg-brand-soft text-brand",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
  }[tone];

  return (
    <div className={cn("card-hover rounded-2xl border border-border bg-elevated p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-fg-muted">{label}</p>
        {icon ? <span className={cn("flex size-8 items-center justify-center rounded-lg", iconTone)}>{icon}</span> : null}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{typeof value === "number" ? <CountUp value={value} /> : value}</p>
      {hint ? <p className="mt-1 text-xs text-fg-subtle">{hint}</p> : null}
    </div>
  );
}

import { Badge } from "@/components/ui/Badge";
import { STATUS_META } from "@/lib/format";
import type { SongStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: SongStatus }) {
  const meta = STATUS_META[status];
  const live = status === "QUEUED" || status === "GENERATING";
  return (
    <Badge tone={meta.tone} dot>
      <span className={live ? "animate-pulse" : undefined}>{meta.label}</span>
    </Badge>
  );
}

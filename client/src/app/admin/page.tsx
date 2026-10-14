import type { Metadata } from "next";
import {
  AlertOctagon,
  Clock3,
  IndianRupee,
  Music2,
  Percent,
  Receipt,
  Repeat,
  Users,
} from "lucide-react";
import { Badge, type Tone } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/StatTile";
import { PageHeader } from "@/components/layout/PageHeader";
import { formatDateTime, formatINR } from "@/lib/format";
import { ADMIN_DAILY, ADMIN_FAILED_JOBS, ADMIN_ORDERS, ADMIN_STATS } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Admin" };

const ORDER_TONE: Record<string, Tone> = {
  COMPLETED: "success",
  GENERATING: "info",
  FAILED: "danger",
  REFUNDED: "warning",
  AWAITING_PAYMENT: "neutral",
};

export default function AdminPage() {
  const s = ADMIN_STATS;
  const costPerSong = Math.round(s.providerCostMinor / s.songsGenerated);
  const revenuePerOrder = Math.round(s.revenueMinor / s.totalOrders);
  const paymentFeePerOrder = Math.round(revenuePerOrder * 0.02);
  const infraPerSong = 500;
  const retryPerSong = Math.round(costPerSong * (s.avgAttemptsPerSong - 1));
  const variableCost = costPerSong + 200 + infraPerSong + paymentFeePerOrder + retryPerSong;
  const contribution = revenuePerOrder - variableCost;
  const margin = Math.round((contribution / revenuePerOrder) * 1000) / 10;

  const last7 = ADMIN_DAILY.slice(-7);
  const prev7 = ADMIN_DAILY.slice(-14, -7);
  const ordersLast7 = last7.reduce((a, d) => a + d.orders, 0);
  const ordersPrev7 = prev7.reduce((a, d) => a + d.orders, 0);
  const weekDelta = Math.round(((ordersLast7 - ordersPrev7) / ordersPrev7) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        eyebrow="Admin"
        title="Operations overview"
        description="Orders, generation health, and unit economics. All figures are mock data for the prototype."
        action={<Badge tone="warning">Internal</Badge>}
      />

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total users" value={s.totalUsers.toLocaleString("en-IN")} icon={<Users className="size-4" />} tone="brand" />
        <StatTile label="Total orders" value={s.totalOrders.toLocaleString("en-IN")} hint={`${weekDelta >= 0 ? "+" : ""}${weekDelta}% vs previous 7 days`} icon={<Receipt className="size-4" />} />
        <StatTile label="Revenue" value={formatINR(s.revenueMinor)} hint={`${formatINR(revenuePerOrder)} per order`} icon={<IndianRupee className="size-4" />} tone="success" />
        <StatTile label="Songs generated" value={s.songsGenerated.toLocaleString("en-IN")} icon={<Music2 className="size-4" />} />
        <StatTile label="Success rate" value={`${(s.successRate * 100).toFixed(1)}%`} icon={<Percent className="size-4" />} tone="success" />
        <StatTile label="Failed jobs" value={s.failedJobs} hint={`${ADMIN_FAILED_JOBS.filter((j) => j.paid).length} paid, need action`} icon={<AlertOctagon className="size-4" />} tone="danger" />
        <StatTile label="Avg generation time" value={`${s.avgGenerationSeconds}s`} icon={<Clock3 className="size-4" />} />
        <StatTile label="Attempts per song" value={s.avgAttemptsPerSong.toFixed(2)} hint="Includes regenerations" icon={<Repeat className="size-4" />} tone="warning" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-border bg-elevated">
          <div className="border-b border-border px-5 py-4">
            <h2 className="font-semibold">Recent orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-fg-subtle">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Song</th>
                  <th className="px-3 py-3 font-medium">Plan</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-3 py-3 text-center font-medium">Attempts</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ADMIN_ORDERS.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 font-mono text-xs">{o.id}</td>
                    <td className="px-3 py-3">{o.customer}</td>
                    <td className="px-3 py-3 text-fg-muted">
                      {o.recipient} · {o.relationship}
                    </td>
                    <td className="px-3 py-3">{o.plan}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatINR(o.amountMinor)}</td>
                    <td className="px-3 py-3 text-center tabular-nums">{o.attempts}</td>
                    <td className="px-3 py-3">
                      <Badge tone={ORDER_TONE[o.status]}>{o.status.replace("_", " ").toLowerCase()}</Badge>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-fg-muted">{formatDateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-elevated p-5">
            <h2 className="font-semibold">Unit economics per order</h2>
            <p className="mt-1 text-xs text-fg-muted">Modeled from current averages. Replace with real provider invoices.</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Average revenue" value={formatINR(revenuePerOrder)} strong />
              <Row label="Music generation" value={`− ${formatINR(costPerSong)}`} />
              <Row label="Lyrics generation" value={`− ${formatINR(200)}`} />
              <Row label="Retry allowance" value={`− ${formatINR(retryPerSong)}`} />
              <Row label="Infra, storage, delivery" value={`− ${formatINR(infraPerSong)}`} />
              <Row label="Payment processing" value={`− ${formatINR(paymentFeePerOrder)}`} />
            </dl>
            <div className="my-3 border-t border-border" />
            <Row label="Contribution" value={formatINR(contribution)} strong />
            <div className="mt-3 flex items-center justify-between rounded-xl bg-success-soft px-3 py-2 text-sm">
              <span className="font-medium text-success">Contribution margin</span>
              <span className="font-bold text-success">{margin}%</span>
            </div>
            <div className="mt-3 text-xs text-fg-subtle">
              Refunds to date: {formatINR(s.refundsMinor)} ({((s.refundsMinor / s.revenueMinor) * 100).toFixed(1)}% of revenue)
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-elevated p-5">
            <h2 className="font-semibold">Last 14 days</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-fg-subtle">
                <tr>
                  <th className="py-1.5 font-medium">Day</th>
                  <th className="py-1.5 text-right font-medium">Orders</th>
                  <th className="py-1.5 text-right font-medium">Revenue</th>
                  <th className="py-1.5 text-right font-medium">API cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ADMIN_DAILY.slice(-7).map((d) => (
                  <tr key={d.day}>
                    <td className="py-1.5 text-fg-muted">{d.day}</td>
                    <td className="py-1.5 text-right tabular-nums">{d.orders}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatINR(d.revenueMinor)}</td>
                    <td className="py-1.5 text-right tabular-nums text-fg-muted">{formatINR(d.costMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-fg-subtle">Showing the latest 7 of 14 days.</p>
          </section>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-elevated">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold">Failed jobs</h2>
            <p className="text-xs text-fg-muted">Dead-letter queue. Paid failures need a retry or refund decision.</p>
          </div>
          <Badge tone="danger">{ADMIN_FAILED_JOBS.length} open</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-fg-subtle">
              <tr>
                <th className="px-5 py-3 font-medium">Job</th>
                <th className="px-3 py-3 font-medium">Order</th>
                <th className="px-3 py-3 font-medium">Provider</th>
                <th className="px-3 py-3 font-medium">Error</th>
                <th className="px-3 py-3 text-center font-medium">Attempts</th>
                <th className="px-3 py-3 font-medium">Paid</th>
                <th className="px-5 py-3 font-medium">Failed at</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ADMIN_FAILED_JOBS.map((j) => (
                <tr key={j.id} className="hover:bg-muted/40">
                  <td className="px-5 py-3 font-mono text-xs">{j.id}</td>
                  <td className="px-3 py-3 font-mono text-xs">{j.songId}</td>
                  <td className="px-3 py-3">{j.provider}</td>
                  <td className="px-3 py-3">
                    <p className="font-mono text-xs text-danger">{j.errorCode}</p>
                    <p className="text-xs text-fg-muted">{j.errorMessage}</p>
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">{j.attempts}</td>
                  <td className="px-3 py-3">{j.paid ? <Badge tone="warning">Paid</Badge> : <Badge>Unpaid</Badge>}</td>
                  <td className="px-5 py-3 whitespace-nowrap text-fg-muted">{formatDateTime(j.failedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className={strong ? "font-medium" : "text-fg-muted"}>{label}</dt>
      <dd className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{value}</dd>
    </div>
  );
}

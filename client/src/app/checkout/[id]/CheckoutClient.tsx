"use client";

import { Check, Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LyricsView } from "@/components/songs/LyricsView";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import * as api from "@/lib/api";
import { GENRES, LANGUAGES, PLANS, PLAN_FOR_DURATION, RELATIONSHIPS, VOCALS, labelFor } from "@/lib/options";
import { useIsHydrated, useSong } from "@/lib/store";
import type { PlanId } from "@/lib/types";

type Phase = "idle" | "creating" | "paying" | "verifying";

export function CheckoutClient({ songId }: { songId: string }) {
  const hydrated = useIsHydrated();
  const song = useSong(songId);
  const router = useRouter();
  const [planId, setPlanId] = useState<PlanId | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  if (!song) {
    return (
      <EmptyState
        title="We couldn't find that song"
        description="It may have been deleted, or the link is incorrect."
        action={<LinkButton href="/dashboard">Go to my songs</LinkButton>}
      />
    );
  }

  const approved = api.approvedLyrics(song);
  if (!approved) {
    return (
      <EmptyState
        title="Approve the lyrics first"
        description="Checkout opens once you've reviewed and approved a lyrics version."
        action={<LinkButton href={`/create?song=${song.id}`}>Back to lyrics</LinkButton>}
      />
    );
  }

  if (song.payments.some((p) => p.status === "PAID")) {
    return (
      <EmptyState
        icon={<Check className="size-8 text-success" />}
        title="This song is already paid for"
        description="You can track generation or listen to the result on the song page."
        action={<LinkButton href={`/songs/${song.id}`}>Open song</LinkButton>}
      />
    );
  }

  const selectedPlanId = planId ?? PLAN_FOR_DURATION[song.duration];
  const plan = PLANS.find((p) => p.id === selectedPlanId)!;
  const busy = phase !== "idle";

  const pay = async () => {
    setError(null);
    try {
      setPhase("creating");
      const order = await api.createCheckout(song.id, selectedPlanId);
      setPhase("paying");
      await new Promise((r) => setTimeout(r, 1200));
      setPhase("verifying");
      await api.confirmPayment(song.id, order.orderId);
      router.push(`/songs/${song.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment could not be completed.");
      setPhase("idle");
    }
  };

  const phaseLabel: Record<Phase, string> = {
    idle: `Pay ${formatINR(plan.priceMinor)}`,
    creating: "Creating order…",
    paying: "Waiting for Razorpay…",
    verifying: "Verifying payment…",
  };

  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Checkout</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Almost there, {song.senderName}</h1>
        <p className="mt-1.5 text-sm text-fg-muted">Pick a plan and we will start composing the moment payment is confirmed.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold">Choose a plan</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {PLANS.map((p) => {
                const selected = p.id === selectedPlanId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setPlanId(p.id)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl border bg-elevated p-4 text-left transition-all",
                      selected ? "border-brand ring-2 ring-[var(--ring)]" : "border-border hover:border-border-strong",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-semibold">{p.name}</span>
                      {selected ? (
                        <span className="flex size-5 items-center justify-center rounded-full bg-brand text-white">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      ) : null}
                    </div>
                    <span className="mt-2 text-2xl font-bold">{formatINR(p.priceMinor)}</span>
                    <ul className="mt-3 space-y-1 text-xs text-fg-muted">
                      {p.features.slice(0, 3).map((f) => (
                        <li key={f}>· {f}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-elevated">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="text-sm font-semibold">Approved lyrics · v{approved.version}</h2>
              <Link href={`/create?song=${song.id}`} className="text-xs font-medium text-brand hover:underline">
                Change
              </Link>
            </div>
            <div className="max-h-80 overflow-y-auto px-5 py-5">
              <p className="mb-4 text-lg font-semibold">{approved.content.title}</p>
              <LyricsView content={approved.content} className="text-sm" />
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-elevated p-5">
            <h2 className="font-semibold">Order summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="For" value={`${song.recipientName} · ${labelFor(RELATIONSHIPS, song.relationship)}`} />
              <Row label="Genre" value={labelFor(GENRES, song.genre)} />
              <Row label="Voice" value={labelFor(VOCALS, song.vocals)} />
              <Row label="Language" value={labelFor(LANGUAGES, song.language)} />
              <Row label="Send to" value={song.contactEmail} />
            </dl>
            <div className="my-4 border-t border-border" />
            <dl className="space-y-2 text-sm">
              <Row label={plan.name} value={formatINR(plan.priceMinor)} />
              <Row label="GST" value="Included" muted />
            </dl>
            <div className="my-4 border-t border-border" />
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-2xl font-bold">{formatINR(plan.priceMinor)}</span>
            </div>

            {error ? <p className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">{error}</p> : null}

            <Button size="lg" className="mt-5 w-full" onClick={pay} loading={busy} icon={<Lock className="size-4" />}>
              {phaseLabel[phase]}
            </Button>
            <p className="mt-3 flex items-start gap-1.5 text-xs text-fg-subtle">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              Simulated Razorpay checkout. No real payment is taken in this prototype.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={cn("text-right font-medium", muted && "font-normal text-fg-muted")}>{value}</dd>
    </div>
  );
}

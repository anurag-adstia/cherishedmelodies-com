"use client";

import { ArrowRight, Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export function ContactStep({
  recipientName,
  email,
  phone,
  errors,
  busy,
  onChange,
  onSubmit,
}: {
  recipientName: string;
  email: string;
  phone: string;
  errors: { email?: string; phone?: string };
  busy: boolean;
  onChange: (patch: { email?: string; phone?: string }) => void;
  onSubmit: () => void;
}) {
  const name = recipientName || "their";
  const possessive = recipientName ? `${recipientName}’s` : "their";

  return (
    <div>
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl">
          Where should we send <span className="text-brand">{possessive}</span> song?
        </h2>
        <p className="mt-2 text-lg text-fg-muted">
          We&apos;re writing it from your story. The lyrics preview is ready in about a minute.
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-success-soft px-4 py-1.5 text-sm font-semibold text-success">
          <Check className="size-4" /> Lyrics preview before you pay
        </span>
      </div>

      <form
        className="mt-8 rounded-3xl border border-border bg-elevated p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="space-y-5">
          <Field label="Your email" htmlFor="contactEmail" error={errors.email} required>
            <Input
              id="contactEmail"
              type="email"
              value={email}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="you@example.com"
              autoComplete="email"
              className="rounded-2xl px-5 py-4 text-lg"
            />
          </Field>
          <Field label="Your mobile number" htmlFor="contactPhone" error={errors.phone} hint="We'll text you the moment the song is ready.">
            <Input
              id="contactPhone"
              type="tel"
              value={phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="+91 98765 43210"
              autoComplete="tel"
              className="rounded-2xl px-5 py-4 text-lg"
            />
          </Field>
        </div>

        <Button type="submit" size="lg" className="btn-shine mt-6 w-full text-lg" loading={busy} icon={<ArrowRight className="size-5" />}>
          Create {recipientName ? `${recipientName}’s` : name} Song
        </Button>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-fg-subtle">
          <Lock className="size-3.5" /> Private by default. We never share your story.
        </p>
      </form>
    </div>
  );
}

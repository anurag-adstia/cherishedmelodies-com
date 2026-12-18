"use client";

import { Input } from "@/components/ui/Field";
import { PillGroup } from "@/components/ui/Pill";
import { RELATIONSHIPS } from "@/lib/options";
import type { Relationship } from "@/lib/types";

export function BasicsStep({
  relationship,
  recipientName,
  errors,
  onChange,
}: {
  relationship: Relationship | null;
  recipientName: string;
  errors: { relationship?: string; recipientName?: string };
  onChange: (patch: { relationship?: Relationship; recipientName?: string }) => void;
}) {
  return (
    <div>
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl">Let&apos;s start with the basics</h2>
        <p className="mt-2 text-lg text-fg-muted">Who is this song for?</p>
      </div>

      <div className="mt-10">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Select one</p>
        <PillGroup name="Relationship" options={RELATIONSHIPS} value={relationship} onChange={(relationship) => onChange({ relationship })} size="lg" />
        {errors.relationship ? <p className="mt-2 text-xs text-danger">{errors.relationship}</p> : null}
      </div>

      <div className="mt-10">
        <label htmlFor="recipientName" className="mb-3 block text-xs font-semibold uppercase tracking-wider">
          Their first name
        </label>
        <Input
          id="recipientName"
          value={recipientName}
          onChange={(e) => onChange({ recipientName: e.target.value })}
          placeholder="Jasmine"
          autoComplete="off"
          className="rounded-2xl px-5 py-4 text-lg"
        />
        {errors.recipientName ? <p className="mt-2 text-xs text-danger">{errors.recipientName}</p> : null}
      </div>
    </div>
  );
}

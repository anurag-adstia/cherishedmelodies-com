import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";

/** Stripe Checkout over its REST API (no SDK): one line item, the order total. */

async function stripe<T>(method: "GET" | "POST", path: string, form?: Record<string, string>): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  const data = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe: ${data.error?.message ?? res.status}`);
  return data;
}

export interface StripeSession {
  id: string;
  url: string;
  payment_status: string;
  metadata?: Record<string, string>;
}

export function createStripeSession(input: {
  songId: string;
  amountCents: number;
  name: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<StripeSession> {
  return stripe<StripeSession>("POST", "checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(input.amountCents),
    "line_items[0][price_data][product_data][name]": input.name,
    customer_email: input.email,
    client_reference_id: input.songId,
    "metadata[songId]": input.songId,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
  });
}

export function getStripeSession(id: string): Promise<StripeSession> {
  return stripe<StripeSession>("GET", `checkout/sessions/${encodeURIComponent(id)}`);
}

/** Checks the Stripe-Signature header (v1 scheme, 5 minute tolerance). */
export function verifyStripeSignature(payload: Buffer, header: string | undefined): boolean {
  if (!env.STRIPE_WEBHOOK_SECRET || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = createHmac("sha256", env.STRIPE_WEBHOOK_SECRET).update(`${t}.${payload.toString("utf8")}`).digest("hex");
  const given = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  return given.some((g) => g.length === expected.length && timingSafeEqual(Buffer.from(g), Buffer.from(expected)));
}

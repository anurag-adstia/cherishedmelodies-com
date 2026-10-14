import { randomUUID } from "node:crypto";
import { env } from "../../config/env.js";
import { badRequest, conflict, notFound, unprocessable } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { SongWithRelations } from "../../lib/models.js";
import { db, loadSong } from "../../lib/store.js";
import { mockSignature, paymentProvider, type CheckoutProof } from "../../providers/payments/index.js";
import { PLANS, planCoversDuration } from "../../shared/plans.js";
import type { DurationOption, PlanId } from "../../shared/types.js";
import { startGeneration } from "../generation/generation.service.js";
import { getOwnedSong } from "../songs/songs.service.js";

/*
 * Payments are built but parked: with REQUIRE_PAYMENT=false nothing here is
 * needed to generate a song. Everything still works so the flow can be switched
 * on without code changes.
 */

export interface CheckoutOrder {
  paymentId: string;
  orderId: string;
  amountMinor: number;
  currency: string;
  planId: PlanId;
  provider: string;
  publicKey?: string;
}

export async function createCheckout(userId: string, songId: string, planId: PlanId): Promise<CheckoutOrder> {
  const song = getOwnedSong(userId, songId);
  if (!song.lyrics.some((l) => l.approved)) throw unprocessable("Approve the lyrics before checking out");
  if (song.payments.some((p) => p.status === "PAID")) throw conflict("This song has already been paid for");
  if (!planCoversDuration(planId, song.duration as DurationOption)) {
    throw unprocessable(`The ${PLANS[planId].name} plan does not cover a ${song.duration} song. Choose a larger plan or shorten the song.`);
  }

  const plan = PLANS[planId];
  const provider = paymentProvider();

  // Reuse a live pending order for the same plan instead of creating a fresh one on every page load.
  const pending = song.payments.find((p) => p.status === "PENDING" && p.planId === planId && p.providerOrderId && p.provider === provider.name);
  if (pending?.providerOrderId) {
    return { paymentId: pending.id, orderId: pending.providerOrderId, amountMinor: pending.amountMinor, currency: pending.currency, planId, provider: provider.name, publicKey: env.RAZORPAY_KEY_ID };
  }

  const payment = db.payments.insert({
    songId,
    provider: provider.name,
    providerOrderId: null,
    providerPaymentId: null,
    planId,
    amountMinor: plan.priceMinor,
    currency: plan.currency,
    status: "PENDING",
  });
  const order = await provider.createOrder({ paymentId: payment.id, amountMinor: plan.priceMinor, currency: plan.currency, notes: { songId, userId, planId } });
  db.payments.update(payment.id, { providerOrderId: order.providerOrderId });

  return { paymentId: payment.id, orderId: order.providerOrderId, amountMinor: plan.priceMinor, currency: plan.currency, planId, provider: provider.name, publicKey: order.publicKey };
}

/** Transitions a payment to PAID exactly once and kicks off generation. Safe from both the browser verification and the webhook. */
async function markPaidAndGenerate(paymentId: string, providerPaymentId: string | undefined): Promise<boolean> {
  const payment = db.payments.get(paymentId);
  if (!payment || payment.status !== "PENDING") return false; // idempotent no-op
  db.payments.update(paymentId, { status: "PAID", providerPaymentId: providerPaymentId ?? payment.providerPaymentId });
  try {
    await startGeneration(payment.songId, "initial");
  } catch (error) {
    // Payment is recorded; a generation conflict (already running) is fine, anything else must be visible to ops.
    logger.error({ err: error, paymentId }, "Payment captured but generation could not start");
  }
  return true;
}

export interface VerifyInput extends Partial<CheckoutProof> {
  orderId: string;
  mock?: boolean;
}

/** Browser-side confirmation. Verified cryptographically; the webhook is the second source of truth. */
export async function verifyCheckout(userId: string, songId: string, input: VerifyInput): Promise<SongWithRelations> {
  const song = getOwnedSong(userId, songId);
  const payment = song.payments.find((p) => p.providerOrderId === input.orderId);
  if (!payment) throw notFound("Payment order");
  if (payment.status === "PAID") return song;

  const provider = paymentProvider();
  let proof: CheckoutProof;
  if (provider.name === "mock" && input.mock) {
    const providerPaymentId = `pay_mock_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
    proof = { providerOrderId: input.orderId, providerPaymentId, signature: mockSignature(input.orderId, providerPaymentId) };
  } else {
    if (!input.providerPaymentId || !input.signature) throw badRequest("providerPaymentId and signature are required");
    proof = { providerOrderId: input.orderId, providerPaymentId: input.providerPaymentId, signature: input.signature };
  }

  if (!provider.verifyCheckout(proof)) {
    logger.warn({ paymentId: payment.id }, "Checkout signature verification failed");
    throw badRequest("Payment verification failed");
  }

  await markPaidAndGenerate(payment.id, proof.providerPaymentId);
  return loadSong(songId)!;
}

export type WebhookResult = { status: "processed" | "duplicate" | "ignored" | "unmatched"; eventType?: string };

export async function handlePaymentWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): Promise<WebhookResult> {
  const provider = paymentProvider();
  const event = provider.parseWebhook(rawBody, headers);
  if (!event) throw badRequest("Invalid webhook signature");

  // Record first so a redelivery of the same event is a no-op.
  if (db.webhookEvents.find((e) => e.provider === provider.name && e.eventId === event.eventId)) {
    return { status: "duplicate", eventType: event.eventType };
  }
  db.webhookEvents.insert({ provider: provider.name, eventId: event.eventId, eventType: event.eventType, payload: JSON.parse(rawBody.toString("utf8")) });

  if (event.outcome === "ignored") return { status: "ignored", eventType: event.eventType };

  const payment = event.providerOrderId
    ? db.payments.find((p) => p.providerOrderId === event.providerOrderId)
    : event.providerPaymentId
      ? db.payments.find((p) => p.providerPaymentId === event.providerPaymentId)
      : undefined;
  if (!payment) {
    logger.warn({ eventType: event.eventType, orderId: event.providerOrderId }, "Webhook did not match a payment");
    return { status: "unmatched", eventType: event.eventType };
  }

  switch (event.outcome) {
    case "paid":
      await markPaidAndGenerate(payment.id, event.providerPaymentId);
      break;
    case "failed":
      if (payment.status === "PENDING") db.payments.update(payment.id, { status: "FAILED", providerPaymentId: event.providerPaymentId ?? null });
      break;
    case "refunded":
      if (payment.status === "PAID") db.payments.update(payment.id, { status: "REFUNDED" });
      break;
  }
  return { status: "processed", eventType: event.eventType };
}

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";
import type { CheckoutProof, CreateOrderInput, PaymentProvider, ProviderOrder, WebhookPayment } from "./payment.provider.js";

/**
 * Development-only payments. Orders are created locally and a checkout is
 * "verified" with an HMAC the client can compute from the order id, or by
 * calling POST /api/songs/:id/payments/verify with `{ mock: true }`.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";

  async createOrder(_input: CreateOrderInput): Promise<ProviderOrder> {
    return { providerOrderId: `order_mock_${randomUUID().replace(/-/g, "").slice(0, 14)}`, publicKey: "rzp_test_mock" };
  }

  verifyCheckout({ providerOrderId, providerPaymentId, signature }: CheckoutProof): boolean {
    const expected = mockSignature(providerOrderId, providerPaymentId);
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  parseWebhook(rawBody: Buffer): WebhookPayment | null {
    const event = JSON.parse(rawBody.toString("utf8")) as { id?: string; event: string; order_id?: string; payment_id?: string };
    const outcome = event.event === "payment.captured" ? "paid" : event.event === "payment.failed" ? "failed" : event.event === "refund.processed" ? "refunded" : "ignored";
    return { eventId: event.id ?? randomUUID(), eventType: event.event, providerOrderId: event.order_id, providerPaymentId: event.payment_id, outcome };
  }
}

export function mockSignature(orderId: string, paymentId: string): string {
  return createHmac("sha256", env.JWT_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
}

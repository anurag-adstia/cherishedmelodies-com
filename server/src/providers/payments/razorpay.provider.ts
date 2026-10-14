import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import type { CheckoutProof, CreateOrderInput, PaymentProvider, ProviderOrder, WebhookPayment } from "./payment.provider.js";

const API = "https://api.razorpay.com/v1";

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly name = "razorpay";

  private authHeader(): string {
    return "Basic " + Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
  }

  async createOrder(input: CreateOrderInput): Promise<ProviderOrder> {
    const response = await fetch(`${API}/orders`, {
      method: "POST",
      headers: { Authorization: this.authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: input.amountMinor,
        currency: input.currency,
        receipt: input.paymentId,
        notes: input.notes,
      }),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      logger.error({ status: response.status, body: text.slice(0, 1000) }, "Razorpay order creation failed");
      throw new Error(`Razorpay order creation failed (${response.status})`);
    }
    const data = (await response.json()) as { id: string };
    return { providerOrderId: data.id, publicKey: env.RAZORPAY_KEY_ID };
  }

  verifyCheckout({ providerOrderId, providerPaymentId, signature }: CheckoutProof): boolean {
    const expected = createHmac("sha256", env.RAZORPAY_KEY_SECRET!).update(`${providerOrderId}|${providerPaymentId}`).digest("hex");
    return safeEqual(expected, signature);
  }

  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookPayment | null {
    const signature = header(headers, "x-razorpay-signature");
    if (!signature) return null;
    const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET!).update(rawBody).digest("hex");
    if (!safeEqual(expected, signature)) return null;

    const event = JSON.parse(rawBody.toString("utf8")) as {
      event: string;
      payload?: { payment?: { entity?: { id: string; order_id: string } }; refund?: { entity?: { payment_id: string } } };
    };
    const eventId = header(headers, "x-razorpay-event-id") ?? `${event.event}:${event.payload?.payment?.entity?.id ?? "unknown"}`;
    const payment = event.payload?.payment?.entity;

    switch (event.event) {
      case "payment.captured":
      case "order.paid":
        return { eventId, eventType: event.event, providerOrderId: payment?.order_id, providerPaymentId: payment?.id, outcome: "paid" };
      case "payment.failed":
        return { eventId, eventType: event.event, providerOrderId: payment?.order_id, providerPaymentId: payment?.id, outcome: "failed" };
      case "refund.processed":
        return { eventId, eventType: event.event, providerPaymentId: event.payload?.refund?.entity?.payment_id, outcome: "refunded" };
      default:
        return { eventId, eventType: event.event, outcome: "ignored" };
    }
  }
}

function header(headers: Record<string, string | string[] | undefined>, name: string): string | undefined {
  const v = headers[name];
  return Array.isArray(v) ? v[0] : v;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

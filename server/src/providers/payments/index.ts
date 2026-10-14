import { env } from "../../config/env.js";
import { MockPaymentProvider } from "./mock.provider.js";
import type { PaymentProvider } from "./payment.provider.js";
import { RazorpayPaymentProvider } from "./razorpay.provider.js";

let instance: PaymentProvider | undefined;

export function paymentProvider(): PaymentProvider {
  if (!instance) instance = env.PAYMENT_PROVIDER === "razorpay" ? new RazorpayPaymentProvider() : new MockPaymentProvider();
  return instance;
}

export { mockSignature } from "./mock.provider.js";
export type { PaymentProvider, CheckoutProof, WebhookPayment } from "./payment.provider.js";

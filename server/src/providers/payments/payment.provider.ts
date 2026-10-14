export interface CreateOrderInput {
  /** Our payment row id, sent to the provider as the receipt for reconciliation. */
  paymentId: string;
  amountMinor: number;
  currency: string;
  notes: Record<string, string>;
}

export interface ProviderOrder {
  providerOrderId: string;
  /** Public key the browser checkout widget needs (Razorpay key_id). */
  publicKey?: string;
}

export interface CheckoutProof {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}

export interface WebhookPayment {
  eventId: string;
  eventType: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  /** "paid" | "failed" | "refunded" | "ignored" */
  outcome: "paid" | "failed" | "refunded" | "ignored";
}

export interface PaymentProvider {
  readonly name: string;
  createOrder(input: CreateOrderInput): Promise<ProviderOrder>;
  /** Verifies the signature the browser checkout returns after a successful payment. */
  verifyCheckout(proof: CheckoutProof): boolean;
  /** Verifies and parses a webhook. Returns null when the signature is invalid. */
  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookPayment | null;
}

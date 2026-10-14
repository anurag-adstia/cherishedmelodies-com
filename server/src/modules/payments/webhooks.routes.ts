import express, { Router } from "express";
import { logger } from "../../lib/logger.js";
import { handlePaymentWebhook } from "./payments.service.js";

/**
 * Webhooks need the raw body for signature verification, so this router is
 * mounted before the JSON body parser.
 */
export const webhooksRouter = Router();

webhooksRouter.post("/payments", express.raw({ type: "*/*", limit: "1mb" }), async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
  const result = await handlePaymentWebhook(raw, req.headers);
  logger.info(result, "Payment webhook");
  res.json(result);
});

/** Reserved for providers that call back asynchronously. ElevenLabs returns audio inline, so this only acknowledges. */
webhooksRouter.post("/music", express.raw({ type: "*/*", limit: "1mb" }), (_req, res) => {
  res.status(202).json({ status: "ignored", message: "The configured music provider does not use callbacks" });
});

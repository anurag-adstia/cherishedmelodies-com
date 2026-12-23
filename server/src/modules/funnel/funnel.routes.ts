import express, { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { parseBody } from "../../lib/validate.js";
import { getStripeSession, verifyStripeSignature } from "../../providers/checkout/stripe.js";
import {
  createCheckout,
  getOrderSong,
  markPaid,
  orderView,
  previewClip,
  previewStatus,
  requestFix,
  songPagePath,
  subscribe,
  undoFix,
} from "./funnel.service.js";

/** Calls made by the song preview page script (client/public/js/preview.js). */
export const previewRouter = Router();

const orderIdOf = (v: unknown) => z.string().uuid().parse(v);

previewRouter.get("/status", (req, res) => {
  res.set("Cache-Control", "no-store").json(previewStatus(orderIdOf(req.query.orderId)));
});

previewRouter.post("/fix", async (req, res) => {
  const body = parseBody(z.object({ orderId: z.string().uuid(), requestText: z.string().max(5000) }), req.body);
  res.json(await requestFix(body.orderId, body.requestText));
});

previewRouter.post("/undo-fix", (req, res) => {
  const { orderId } = parseBody(z.object({ orderId: z.string().uuid() }), req.body);
  res.json(undoFix(orderId));
});

previewRouter.get("/audio", async (req, res) => {
  const { body, mimeType } = await previewClip(orderIdOf(req.query.orderId), z.string().uuid().parse(req.query.a));
  res.set({ "Content-Type": mimeType, "Cache-Control": "private, max-age=3600", "Accept-Ranges": "none" }).send(body);
});

export const checkoutRouter = Router();

checkoutRouter.post("/create", async (req, res) => {
  const body = parseBody(
    z.object({
      orderId: z.string().uuid(),
      deliveryTier: z.enum(["christmas30", "rush", "standard"]),
      includeLyricsPdf: z.boolean().default(false),
      includeSecondVersion: z.boolean().default(false),
    }),
    req.body,
  );
  res.json(await createCheckout(body));
});

/** Test checkout (CHECKOUT_PROVIDER=mock): marks the order paid at once. */
checkoutRouter.get("/mock", async (req, res) => {
  if (env.CHECKOUT_PROVIDER !== "mock") return res.status(404).end();
  const song = await markPaid(orderIdOf(req.query.orderId), null);
  res.redirect(303, `${songPagePath(song)}?songOrderId=${song.id}`);
});

/** Stripe sends the buyer here after paying; the session is checked with Stripe before anything is marked paid. */
checkoutRouter.get("/return", async (req, res) => {
  const session = await getStripeSession(z.string().min(1).parse(req.query.session_id));
  const songId = session.metadata?.songId;
  if (!songId) return res.status(400).send("Unknown checkout");
  const song = getOrderSong(songId);
  if (session.payment_status === "paid") {
    const paid = await markPaid(songId, session.id);
    return res.redirect(303, `${songPagePath(paid)}?songOrderId=${paid.id}`);
  }
  res.redirect(303, `${song.returnPath}?songOrderId=${song.id}`);
});

/** Stripe webhook (raw body): covers buyers who close the tab before returning. */
export const stripeWebhookRouter = Router();
stripeWebhookRouter.post("/", express.raw({ type: "*/*", limit: "1mb" }), async (req, res) => {
  const raw = req.body as Buffer;
  if (!verifyStripeSignature(raw, req.get("stripe-signature"))) return res.status(400).send("Bad signature");
  const event = JSON.parse(raw.toString("utf8")) as { type: string; data: { object: { id: string; payment_status?: string; metadata?: { songId?: string } } } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.payment_status === "paid" && s.metadata?.songId) {
      await markPaid(s.metadata.songId, s.id).catch((err) => logger.error({ err, songId: s.metadata?.songId }, "Webhook markPaid failed"));
    }
  }
  res.json({ received: true });
});

/** "Before you go" popup sign-up. */
export const subscribeRouter = Router();
subscribeRouter.post("/", async (req, res) => {
  const { email, source } = parseBody(z.object({ email: z.string().trim().email().max(254), source: z.string().max(40).default("popup") }), req.body);
  res.json(await subscribe(email, source));
});

/** The bought song, for /cherished-musical-memories/<code>/song. */
export const orderRouter = Router();
orderRouter.get("/:id", async (req, res) => {
  res.set("Cache-Control", "no-store").json(await orderView(orderIdOf(req.params.id)));
});

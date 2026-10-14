import { Router } from "express";
import { z } from "zod";
import { parseBody } from "../../lib/validate.js";
import { PLAN_IDS } from "../../shared/types.js";
import { currentUser } from "../auth/auth.middleware.js";
import { serializeSong } from "../songs/songs.serializer.js";
import { createCheckout, verifyCheckout } from "./payments.service.js";

/** Mounted at /api/songs/:id */
export const paymentsRouter = Router({ mergeParams: true });

const songId = (params: Record<string, unknown>) => String(params.id);

paymentsRouter.post("/checkout", async (req, res) => {
  const { planId } = parseBody(z.object({ planId: z.enum(PLAN_IDS) }), req.body);
  res.status(201).json(await createCheckout(currentUser(req).id, songId(req.params), planId));
});

const VerifySchema = z.object({
  orderId: z.string().min(1),
  providerPaymentId: z.string().min(1).optional(),
  signature: z.string().min(1).optional(),
  mock: z.boolean().optional(),
});

paymentsRouter.post("/payments/verify", async (req, res) => {
  const song = await verifyCheckout(currentUser(req).id, songId(req.params), parseBody(VerifySchema, req.body));
  res.json(await serializeSong(song));
});

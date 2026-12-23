import { Router } from "express";
import { z } from "zod";
import { notFound } from "../../lib/errors.js";
import { db, loadSong } from "../../lib/store.js";
import { parseBody } from "../../lib/validate.js";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import { reconcileStaleJobs } from "../generation/generation.processor.js";
import { startGeneration } from "../generation/generation.service.js";
import { serializeSong } from "../songs/songs.serializer.js";

/** Rough per-song provider spend used for the admin unit-economics tiles. */
const PROVIDER_COST_ESTIMATE_MINOR = Number(process.env.PROVIDER_COST_ESTIMATE_MINOR ?? 2740);

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const ms = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

adminRouter.get("/stats", (_req, res) => {
  const paid = db.payments.filter((p) => p.status === "PAID");
  const refunded = db.payments.filter((p) => p.status === "REFUNDED");
  const completedJobs = db.jobs.filter((j) => j.status === "COMPLETED");
  const failedJobs = db.jobs.count((j) => j.status === "FAILED");
  const finished = completedJobs.length + failedJobs;
  const timed = completedJobs.filter((j) => j.startedAt && j.completedAt);
  const songsWithJobs = new Map<string, number>();
  for (const j of db.jobs.all()) songsWithJobs.set(j.songId, (songsWithJobs.get(j.songId) ?? 0) + 1);

  res.json({
    totalUsers: db.users.count(),
    totalOrders: paid.length,
    revenueMinor: paid.reduce((s, p) => s + p.amountMinor, 0),
    songsGenerated: completedJobs.length,
    successRate: finished ? completedJobs.length / finished : 0,
    failedJobs,
    avgGenerationSeconds: timed.length ? Math.round(timed.reduce((s, j) => s + (ms(j.completedAt) - ms(j.startedAt)) / 1000, 0) / timed.length) : 0,
    providerCostMinor: completedJobs.length * PROVIDER_COST_ESTIMATE_MINOR,
    refundsMinor: refunded.reduce((s, p) => s + p.amountMinor, 0),
    avgAttemptsPerSong: songsWithJobs.size ? [...songsWithJobs.values()].reduce((a, b) => a + b, 0) / songsWithJobs.size : 0,
  });
});

adminRouter.get("/orders", (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50) || 50, 200);
  const orders = db.payments
    .filter((p) => p.status !== "PENDING")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((p) => {
      const song = db.songs.get(p.songId);
      const user = song ? db.users.get(song.userId) : undefined;
      return {
        id: p.id,
        songId: p.songId,
        customer: user?.name ?? "(deleted)",
        customerEmail: song?.contactEmail || user?.email || "",
        recipient: song?.recipientName ?? "",
        occasion: song?.occasion ?? "",
        plan: p.planId,
        amountMinor: p.amountMinor,
        currency: p.currency,
        paymentStatus: p.status,
        status: p.status === "REFUNDED" ? "REFUNDED" : song?.status ?? "CANCELLED",
        attempts: db.jobs.count((j) => j.songId === p.songId),
        createdAt: p.createdAt,
      };
    });
  res.json({ orders });
});

adminRouter.get("/failed-jobs", (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50) || 50, 200);
  const jobs = db.jobs
    .filter((j) => j.status === "FAILED")
    .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
    .slice(0, limit)
    .map((j) => ({
      id: j.id,
      songId: j.songId,
      provider: j.provider,
      errorCode: j.errorCode ?? "UNKNOWN",
      errorMessage: j.errorMessage ?? "",
      attempts: db.jobs.count((x) => x.songId === j.songId),
      failedAt: j.completedAt ?? j.updatedAt,
      paid: db.payments.count((p) => p.songId === j.songId && p.status === "PAID") > 0,
      songStatus: db.songs.get(j.songId)?.status ?? "CANCELLED",
    }));
  res.json({ jobs });
});

adminRouter.get("/daily", (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days ?? 14) || 14, 1), 90);
  // Buckets are UTC calendar days, ending today.
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setTime(since.getTime() - (days - 1) * 86_400_000);
  const sinceIso = since.toISOString();
  const buckets = new Map<string, { day: string; orders: number; revenueMinor: number; songsGenerated: number; costMinor: number }>();
  for (let i = 0; i < days; i++) {
    const day = new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    buckets.set(day, { day, orders: 0, revenueMinor: 0, songsGenerated: 0, costMinor: 0 });
  }
  for (const p of db.payments.filter((p) => p.status === "PAID" && p.createdAt >= sinceIso)) {
    const b = buckets.get(p.createdAt.slice(0, 10));
    if (b) {
      b.orders += 1;
      b.revenueMinor += p.amountMinor;
    }
  }
  for (const j of db.jobs.filter((j) => j.status === "COMPLETED" && (j.completedAt ?? "") >= sinceIso)) {
    const b = buckets.get(j.completedAt!.slice(0, 10));
    if (b) {
      b.songsGenerated += 1;
      b.costMinor += PROVIDER_COST_ESTIMATE_MINOR;
    }
  }
  res.json({ days: [...buckets.values()] });
});

adminRouter.get("/songs/:id", async (req, res) => {
  const song = loadSong(req.params.id);
  if (!song) throw notFound("Song");
  res.json(await serializeSong(song));
});

/** Ops retry for a failed job, regardless of ownership. */
adminRouter.post("/songs/:id/retry", async (req, res) => {
  if (!db.songs.get(req.params.id)) throw notFound("Song");
  res.status(202).json(await serializeSong(await startGeneration(req.params.id, "retry")));
});

adminRouter.post("/payments/:id/refund", (req, res) => {
  const { reason } = parseBody(z.object({ reason: z.string().max(200).optional() }), req.body ?? {});
  const payment = db.payments.get(req.params.id);
  if (!payment || payment.status !== "PAID") throw notFound("Paid payment");
  db.payments.update(payment.id, { status: "REFUNDED" });
  // Issuing the refund with the provider is a manual step for now; this records the outcome.
  res.json({ status: "REFUNDED", reason: reason ?? null });
});

adminRouter.post("/jobs/reconcile", (_req, res) => {
  res.json({ reconciled: reconcileStaleJobs() });
});

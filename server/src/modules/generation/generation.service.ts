import { env } from "../../config/env.js";
import { conflict, notFound, unprocessable } from "../../lib/errors.js";
import type { SongWithRelations } from "../../lib/models.js";
import { db, loadSong } from "../../lib/store.js";
import { musicProvider } from "../../providers/music/index.js";
import { PLANS } from "../../shared/plans.js";
import type { PlanId } from "../../shared/types.js";
import { enqueueGeneration } from "./queue.js";

export type GenerationReason = "initial" | "regenerate" | "retry";

export const INCLUDED_VERSIONS_WITHOUT_PAYMENT = 3;

/**
 * Creates a generation job and queues it. All entitlement checks live here so
 * the generate endpoint, the payment flow, the regenerate endpoint and the
 * admin retry share one rule set.
 */
export async function startGeneration(songId: string, reason: GenerationReason): Promise<SongWithRelations> {
  const song = loadSong(songId);
  if (!song) throw notFound("Song");

  if (!song.lyrics.some((l) => l.approved)) throw unprocessable("Lyrics must be approved before generating audio");
  if (song.jobs.some((j) => j.status === "QUEUED" || j.status === "PROCESSING")) throw conflict("A generation is already in progress for this song");

  const paid = song.payments.find((p) => p.status === "PAID");
  if (env.REQUIRE_PAYMENT && !paid) throw unprocessable("Payment is required before generating audio");

  const completed = song.jobs.filter((j) => j.status === "COMPLETED").length;
  const plan = paid ? PLANS[paid.planId as PlanId] : undefined;
  // Paid: the plan decides. Unpaid (payment gate off): a small cap so a bug cannot burn provider credit in a loop.
  const includedVersions = paid ? 1 + (plan?.id === "premium" ? 1 : 0) : INCLUDED_VERSIONS_WITHOUT_PAYMENT;
  if (reason !== "retry" && completed >= includedVersions) {
    throw unprocessable(
      !paid
        ? `This song already has ${completed} audio versions, the maximum without a paid plan`
        : plan?.id === "premium"
          ? "This plan includes two audio versions and both have been generated"
          : "This plan includes one audio version. Upgrade to Premium for an extra version",
    );
  }
  if (reason === "retry" && !song.jobs.some((j) => j.status === "FAILED")) throw unprocessable("There is no failed generation to retry");

  const job = db.jobs.insert({
    songId,
    provider: musicProvider().name,
    providerJobId: null,
    status: "QUEUED",
    stage: "preparing",
    attempt: 1,
    errorCode: null,
    errorMessage: null,
    startedAt: null,
    completedAt: null,
  });
  db.songs.update(songId, { status: "QUEUED" });

  await enqueueGeneration({ jobId: job.id, songId });
  return loadSong(songId)!;
}

import type { DurationOption, PlanId } from "./types.js";

export interface Plan {
  id: PlanId;
  name: string;
  priceMinor: number;
  currency: "INR";
  maxDuration: DurationOption;
  unlimitedRevisions: boolean;
  /** Audio versions included once paid. */
  includedVersions: number;
}

/** Prices are the source of truth; the client's PLANS table must match. */
export const PLANS: Record<PlanId, Plan> = {
  short: { id: "short", name: "Short song", priceMinor: 19900, currency: "INR", maxDuration: "short", unlimitedRevisions: false, includedVersions: 1 },
  standard: { id: "standard", name: "Standard song", priceMinor: 39900, currency: "INR", maxDuration: "standard", unlimitedRevisions: false, includedVersions: 1 },
  premium: { id: "premium", name: "Premium song", priceMinor: 69900, currency: "INR", maxDuration: "standard", unlimitedRevisions: true, includedVersions: 2 },
};

/** Hard product rule: no generated song may exceed this. */
export const MAX_SONG_SECONDS = 120;

/** Requested audio length per option. Standard should land between 1:20 and 1:35. Always ≤ MAX_SONG_SECONDS. */
export const DURATION_SECONDS: Record<DurationOption, number> = { short: 60, standard: 90 };

const DURATION_RANK: Record<DurationOption, number> = { short: 0, standard: 1 };

/** A plan can pay for its own duration or any shorter one. */
export function planCoversDuration(planId: PlanId, duration: DurationOption): boolean {
  return DURATION_RANK[PLANS[planId].maxDuration] >= DURATION_RANK[duration];
}

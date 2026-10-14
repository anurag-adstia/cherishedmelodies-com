"use client";

/**
 * Song API used by the pages. Backed by the Express server by default;
 * set NEXT_PUBLIC_USE_MOCK_API=true to run entirely in the browser again.
 */
import * as mock from "../mock/api";
import * as server from "./songs";
import { USE_MOCK_API } from "./http";

type SongApi = typeof server;

const impl: SongApi = USE_MOCK_API ? (mock as unknown as SongApi) : server;

export const createDraft = impl.createDraft;
export const updateDraft = impl.updateDraft;
export const getSong = impl.getSong;
export const listSongs = impl.listSongs;
export const deleteSong = impl.deleteSong;
export const generateLyrics = impl.generateLyrics;
export const updateLyrics = impl.updateLyrics;
export const approveLyrics = impl.approveLyrics;
export const createCheckout = impl.createCheckout;
export const confirmPayment = impl.confirmPayment;
export const startGeneration = impl.startGeneration;
export const regenerateSong = impl.regenerateSong;
export const retryFailed = impl.retryFailed;
export const setSharing = impl.setSharing;
export const getShared = impl.getShared;

export { USE_MOCK_API, REQUIRE_PAYMENT, ApiError } from "./http";
export { ensureSession, cachedUser } from "./auth";
export { latestLyrics, approvedLyrics, currentJob, audioAsset, paidPlan, isInFlight } from "../songHelpers";
export type { CheckoutOrder, SharedSong } from "./songs";

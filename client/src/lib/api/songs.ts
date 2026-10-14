"use client";

import type { LyricsContent, LyricsVersion, Occasion, PlanId, Song, SongFormInput } from "../types";
import { removeSong, setSongs, upsertSong } from "../store";
import { ensureSession, signOut } from "./auth";
import { ApiError, apiFetch } from "./http";

/*
 * Server-backed implementation of the song API. Every call goes to the
 * Express server (see server/README.md) and the result is written into the
 * client store so `useSong` / `useSongs` keep working unchanged.
 */

async function authed<T>(fn: () => Promise<T>): Promise<T> {
  await ensureSession();
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      // Token expired or the account vanished: sign in again once and retry.
      signOut();
      await ensureSession();
      return fn();
    }
    throw err;
  }
}

function remember(song: Song): Song {
  upsertSong(song);
  return song;
}

// ---------- Songs ----------

export async function createDraft(input: SongFormInput, occasion?: Occasion): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>("/api/songs", { method: "POST", body: { ...input, occasion } })));
}

export async function updateDraft(id: string, input: SongFormInput): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${id}`, { method: "PATCH", body: input })));
}

export async function getSong(id: string, signal?: AbortSignal): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${id}`, { signal })));
}

export async function listSongs(): Promise<Song[]> {
  return authed(async () => {
    const { songs } = await apiFetch<{ songs: Song[] }>("/api/users/me/songs");
    setSongs(() => songs);
    return songs;
  });
}

export async function deleteSong(id: string): Promise<void> {
  await authed(() => apiFetch<void>(`/api/songs/${id}`, { method: "DELETE" }));
  removeSong(id);
}

// ---------- Lyrics ----------

export async function generateLyrics(songId: string, note?: string): Promise<LyricsVersion> {
  return authed(async () => {
    const version = await apiFetch<LyricsVersion>(`/api/songs/${songId}/lyrics`, { method: "POST", body: note ? { note } : {} });
    await getSong(songId);
    return version;
  });
}

export async function updateLyrics(songId: string, version: number, content: LyricsContent): Promise<void> {
  await authed(() => apiFetch<LyricsVersion>(`/api/songs/${songId}/lyrics/${version}`, { method: "PATCH", body: content }));
  await getSong(songId);
}

export async function approveLyrics(songId: string, version: number): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${songId}/lyrics/approve`, { method: "POST", body: { version } })));
}

// ---------- Payments ----------

export interface CheckoutOrder {
  orderId: string;
  amountMinor: number;
  currency: "INR";
  planId: PlanId;
}

export async function createCheckout(songId: string, planId: PlanId): Promise<CheckoutOrder> {
  return authed(async () => {
    const order = await apiFetch<{ orderId: string; amountMinor: number; currency: "INR"; planId: PlanId }>(`/api/songs/${songId}/checkout`, {
      method: "POST",
      body: { planId },
    });
    await getSong(songId);
    return { orderId: order.orderId, amountMinor: order.amountMinor, currency: order.currency, planId: order.planId };
  });
}

/** Confirms the mock payment; the server marks it paid and queues generation. */
export async function confirmPayment(songId: string, orderId: string): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${songId}/payments/verify`, { method: "POST", body: { orderId, mock: true } })));
}

// ---------- Generation ----------

export async function startGeneration(songId: string): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${songId}/generate`, { method: "POST" })));
}

export async function regenerateSong(songId: string): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${songId}/regenerate`, { method: "POST" })));
}

export async function retryFailed(songId: string): Promise<Song> {
  return authed(async () => remember(await apiFetch<Song>(`/api/songs/${songId}/retry`, { method: "POST" })));
}

// ---------- Sharing ----------

export async function setSharing(songId: string, enabled: boolean): Promise<string | null> {
  return authed(async () => {
    const { shareToken } = await apiFetch<{ shareToken: string | null }>(`/api/songs/${songId}/share`, { method: "POST", body: { enabled } });
    await getSong(songId);
    return shareToken;
  });
}

export interface SharedSong {
  title: string | null;
  senderName: string;
  recipientName: string;
  occasion: string;
  genre: string;
  vocals: string;
  lyrics: LyricsContent | null;
  audio: { url: string; mimeType: string; durationSeconds?: number } | null;
  createdAt: string;
}

export async function getShared(token: string): Promise<SharedSong> {
  return apiFetch<SharedSong>(`/api/share/${encodeURIComponent(token)}`, { auth: false });
}

export { latestLyrics, approvedLyrics, currentJob, audioAsset, paidPlan } from "../songHelpers";

"use client";

import { useSyncExternalStore } from "react";
import type { Song } from "./types";
import { SEED_SONGS } from "./mock/data";

/**
 * A tiny external store for mock song data.
 * State lives in memory and is mirrored to localStorage so the demo
 * survives refreshes. The server snapshot is always the seed data, and the
 * client swaps in the persisted copy after hydration.
 */

const MOCK_MODE = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
const STORAGE_KEY = MOCK_MODE ? "melodyfortwo.songs.v1" : "melodyfortwo.songs.cache.v1";

interface State {
  songs: Song[];
}

const serverState: State = { songs: MOCK_MODE ? SEED_SONGS : [] };
let state: State = serverState;
let hydrated = false;
const listeners = new Set<() => void>();
const hydrationListeners = new Set<(songs: Song[]) => void>();

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.songs));
  } catch {
    // Storage may be unavailable (private mode, quota). The in-memory copy still works.
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Song[];
      if (Array.isArray(parsed)) state = { songs: parsed };
    }
  } catch {
    state = serverState;
  }
  hydrationListeners.forEach((fn) => fn(state.songs));
}

function emit() {
  listeners.forEach((l) => l());
}

export function getSnapshot(): State {
  hydrate();
  return state;
}

export function getServerSnapshot(): State {
  return serverState;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Runs once on the client when persisted data has been loaded. */
export function onHydrated(fn: (songs: Song[]) => void): () => void {
  if (hydrated) fn(state.songs);
  else hydrationListeners.add(fn);
  return () => hydrationListeners.delete(fn);
}

export function getSongs(): Song[] {
  return getSnapshot().songs;
}

export function getSong(id: string): Song | undefined {
  return getSongs().find((s) => s.id === id);
}

export function setSongs(update: (songs: Song[]) => Song[]) {
  hydrate();
  state = { songs: update(state.songs) };
  persist();
  emit();
}

export function upsertSong(song: Song) {
  setSongs((songs) => {
    const idx = songs.findIndex((s) => s.id === song.id);
    const next = { ...song, updatedAt: new Date().toISOString() };
    if (idx === -1) return [next, ...songs];
    const copy = songs.slice();
    copy[idx] = next;
    return copy;
  });
}

export function patchSong(id: string, patch: (song: Song) => Song) {
  setSongs((songs) => songs.map((s) => (s.id === id ? { ...patch(s), updatedAt: new Date().toISOString() } : s)));
}

export function removeSong(id: string) {
  setSongs((songs) => songs.filter((s) => s.id !== id));
}

export function resetStore() {
  state = { songs: MOCK_MODE ? SEED_SONGS : [] };
  persist();
  emit();
}

export function useSongs(): Song[] {
  return useSyncExternalStore(subscribe, () => getSnapshot().songs, () => getServerSnapshot().songs);
}

export function useSong(id: string): Song | undefined {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshot().songs.find((s) => s.id === id),
    () => getServerSnapshot().songs.find((s) => s.id === id),
  );
}

export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      hydrate();
      return true;
    },
    () => false,
  );
}

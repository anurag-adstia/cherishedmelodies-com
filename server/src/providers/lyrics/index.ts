import { env } from "../../config/env.js";
import { ClaudeLyricsProvider } from "./claude.provider.js";
import type { LyricsProvider } from "./lyrics.provider.js";
import { MockLyricsProvider } from "./mock.provider.js";

let instance: LyricsProvider | undefined;

export function lyricsProvider(): LyricsProvider {
  if (!instance) instance = env.LYRICS_PROVIDER === "claude" ? new ClaudeLyricsProvider() : new MockLyricsProvider();
  return instance;
}

export type { LyricsProvider, LyricsRequest } from "./lyrics.provider.js";

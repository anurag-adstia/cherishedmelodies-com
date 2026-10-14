import { env } from "../../config/env.js";
import { ElevenLabsMusicProvider } from "./elevenlabs.provider.js";
import { MockMusicProvider } from "./mock.provider.js";
import type { MusicProvider } from "./music.provider.js";

let instance: MusicProvider | undefined;

export function musicProvider(): MusicProvider {
  if (!instance) instance = env.MUSIC_PROVIDER === "elevenlabs" ? new ElevenLabsMusicProvider() : new MockMusicProvider();
  return instance;
}

export type { MusicProvider, MusicRequest, MusicResult } from "./music.provider.js";

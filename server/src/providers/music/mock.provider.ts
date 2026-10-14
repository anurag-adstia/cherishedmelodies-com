import { randomUUID } from "node:crypto";
import { GenerationError } from "../../lib/errors.js";
import type { MusicProvider, MusicRequest, MusicResult } from "./music.provider.js";

/**
 * Offline stand-in for a music API. Produces a real, playable WAV file:
 * a gentle chord progression whose length matches the requested duration,
 * so the download, player and storage paths can be exercised without any keys.
 */
export class MockMusicProvider implements MusicProvider {
  readonly name = "mock";

  async generate({ durationSeconds, song }: MusicRequest, hooks?: { onStage?: (s: "composing" | "vocals") => Promise<void> | void }): Promise<MusicResult> {
    await hooks?.onStage?.("composing");
    await sleep(1200);
    // Test hooks: put "[fail]" in the story to force a permanent failure,
    // or "[flaky]" to force a transient one, so the retry paths can be exercised locally.
    if (song.story.includes("[fail]")) throw new GenerationError("PROVIDER_REJECTED", "Mock provider: forced permanent failure.", false);
    if (song.story.includes("[flaky]")) throw new GenerationError("PROVIDER_TIMEOUT", "Mock provider: forced transient failure.", true);
    await hooks?.onStage?.("vocals");
    await sleep(1200);

    const sampleRate = 22_050;
    const seconds = Math.min(durationSeconds, 30); // keep mock files small
    const total = sampleRate * seconds;
    const pcm = Buffer.alloc(total * 2);
    const progression = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
    for (let i = 0; i < total; i++) {
      const t = i / sampleRate;
      const chord = progression[Math.floor(t / 2) % progression.length]!;
      const envelope = 0.5 + 0.5 * Math.sin(Math.PI * ((t % 2) / 2));
      let v = 0;
      for (const f of chord) v += Math.sin(2 * Math.PI * f * t);
      const sample = Math.max(-1, Math.min(1, (v / chord.length) * 0.4 * envelope));
      pcm.writeInt16LE(Math.round(sample * 32767), i * 2);
    }

    return {
      audio: wav(pcm, sampleRate),
      mimeType: "audio/wav",
      fileExtension: "wav",
      providerJobId: `mock_${randomUUID().slice(0, 8)}`,
      durationSeconds: seconds,
    };
  }
}

function wav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

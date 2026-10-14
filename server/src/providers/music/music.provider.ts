import type { LyricsContent, SongBrief } from "../../shared/types.js";

export interface MusicRequest {
  song: SongBrief;
  lyrics: LyricsContent;
  durationSeconds: number;
}

export interface MusicResult {
  audio: Buffer;
  mimeType: string;
  fileExtension: string;
  /** Provider-side identifier for the generated track, when the provider exposes one. */
  providerJobId?: string;
  durationSeconds?: number;
}

export interface MusicProvider {
  readonly name: string;
  generate(input: MusicRequest, hooks?: { onStage?: (stage: "composing" | "vocals") => Promise<void> | void }): Promise<MusicResult>;
}

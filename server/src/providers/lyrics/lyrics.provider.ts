import type { LyricPlan } from "../../shared/lyricsBudget.js";
import type { LyricsContent, SongBrief } from "../../shared/types.js";

export interface LyricsRequest {
  song: SongBrief;
  /** Earlier versions, newest last, so rewrites can diverge from them. */
  previousVersions: LyricsContent[];
  /** Free-text instruction from the user for a rewrite. */
  note?: string;
  durationSeconds: number;
  /** Section order and line budget the lyrics must follow. */
  plan: LyricPlan;
}

export interface LyricsProvider {
  readonly name: string;
  generate(input: LyricsRequest): Promise<LyricsContent>;
}

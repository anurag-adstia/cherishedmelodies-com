import type { DurationOption, LyricSectionType, LyricsContent } from "./types";

/** Hard product limit: no generated song is longer than this. */
export const MAX_SONG_SECONDS = 120;

/** Average length of one sung line at a typical 90–110 BPM pop tempo. */
export const SECONDS_PER_LINE = 3.6;

/** Instrumental lead-in / tail and section breathing room, in seconds. */
const SECTION_PADDING: Record<LyricSectionType, number> = {
  intro: 5,
  verse: 1,
  pre_chorus: 0.5,
  chorus: 1,
  bridge: 1,
  outro: 5,
};

export interface LyricPlan {
  /** What the song should land on. */
  targetSeconds: number;
  /** Never exceed this; always ≤ MAX_SONG_SECONDS. */
  maxSeconds: number;
  /** Section order and the number of sung lines allowed in each. */
  structure: { type: LyricSectionType; lines: number }[];
}

/**
 * Line budgets per song length. Both plans fit comfortably under the
 * two-minute cap once instrumental intro/outro and section breaks are added.
 */
export const LYRIC_PLANS: Record<DurationOption, LyricPlan> = {
  short: {
    targetSeconds: 60,
    maxSeconds: 75,
    structure: [
      { type: "intro", lines: 1 },
      { type: "verse", lines: 4 },
      { type: "chorus", lines: 4 },
      { type: "outro", lines: 1 },
    ],
  },
  standard: {
    targetSeconds: 110,
    maxSeconds: MAX_SONG_SECONDS,
    structure: [
      { type: "intro", lines: 1 },
      { type: "verse", lines: 4 },
      { type: "pre_chorus", lines: 2 },
      { type: "chorus", lines: 4 },
      { type: "verse", lines: 4 },
      { type: "bridge", lines: 2 },
      { type: "chorus", lines: 4 },
      { type: "outro", lines: 2 },
    ],
  },
};

/** Estimated sung length of a lyric sheet, in seconds. */
export function estimateDurationSeconds(content: LyricsContent): number {
  let total = 0;
  for (const section of content.sections) {
    const lines = section.lines.filter((l) => l.trim().length > 0).length;
    total += lines * SECONDS_PER_LINE + SECTION_PADDING[section.type];
  }
  return Math.round(total);
}

export function countLines(content: LyricsContent): number {
  return content.sections.reduce((n, s) => n + s.lines.filter((l) => l.trim().length > 0).length, 0);
}

/** Maximum number of sung lines that still fits under the cap. */
export function maxLinesFor(duration: DurationOption): number {
  return LYRIC_PLANS[duration].structure.reduce((n, s) => n + s.lines, 0);
}

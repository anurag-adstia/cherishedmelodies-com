import type { DurationOption, LyricSectionType, LyricsContent } from "./types";

/** Hard product limit: no generated song is longer than this. */
export const MAX_SONG_SECONDS = 120;

/**
 * Time one sung line gets in a slow, soft ballad, including the space after
 * it for the melody to carry. Denser than this and the model rushes the words.
 */
export const SECONDS_PER_LINE = 5;

/** Every song gets an instrumental intro and outro that carry no lyrics. */
export const INSTRUMENTAL_INTRO_SECONDS = 8;
export const INSTRUMENTAL_OUTRO_SECONDS = 6;

/** Breathing room between sections, in seconds. */
const SECTION_PADDING: Record<LyricSectionType, number> = {
  intro: 2,
  verse: 1,
  pre_chorus: 0.5,
  chorus: 1,
  bridge: 1,
  outro: 2,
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
 * Line budgets per song length. Lyrics cover only the sung sections; the
 * instrumental intro and outro are added by the music plan. A standard song
 * is meant to land between 1:20 and 1:35; MAX_SONG_SECONDS is the ceiling.
 */
export const LYRIC_PLANS: Record<DurationOption, LyricPlan> = {
  short: {
    targetSeconds: 50,
    maxSeconds: 65,
    structure: [
      { type: "verse", lines: 4 },
      { type: "chorus", lines: 3 },
    ],
  },
  standard: {
    targetSeconds: 88,
    maxSeconds: 95,
    structure: [
      { type: "verse", lines: 4 },
      { type: "chorus", lines: 3 },
      { type: "verse", lines: 4 },
      { type: "chorus", lines: 3 },
    ],
  },
};

/** Estimated length of the finished song for a lyric sheet, in seconds. */
export function estimateDurationSeconds(content: LyricsContent): number {
  let total = INSTRUMENTAL_INTRO_SECONDS + INSTRUMENTAL_OUTRO_SECONDS;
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

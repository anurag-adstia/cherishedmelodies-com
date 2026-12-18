import { MAX_SONG_SECONDS } from "./plans.js";
import type { DurationOption, LyricSection, LyricsContent } from "./types.js";

/*
 * Mirrors client/src/lib/lyricsBudget.ts. Keep the two in sync: the client
 * shows the estimate and blocks approval; the server enforces it.
 */

/**
 * Time one sung line gets in a slow, soft ballad, including the space after
 * it for the melody to carry. Denser than this and the model rushes the words.
 */
export const SECONDS_PER_LINE = 5;

/** Every song gets an instrumental intro and outro that carry no lyrics. */
export const INSTRUMENTAL_INTRO_SECONDS = 8;
export const INSTRUMENTAL_OUTRO_SECONDS = 6;

/** Breathing room between sections, in seconds. */
export const SECTION_PADDING: Record<LyricSection["type"], number> = {
  intro: 2,
  verse: 1,
  pre_chorus: 0.5,
  chorus: 1,
  bridge: 1,
  outro: 2,
};

export interface LyricPlan {
  targetSeconds: number;
  maxSeconds: number;
  structure: { type: LyricSection["type"]; lines: number }[];
}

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

export function lyricPlanFor(duration: string): LyricPlan {
  return LYRIC_PLANS[duration as DurationOption] ?? LYRIC_PLANS.standard;
}

/** Estimated length of the finished song for a lyric sheet, in seconds. */
export function estimateDurationSeconds(content: LyricsContent): number {
  let total = INSTRUMENTAL_INTRO_SECONDS + INSTRUMENTAL_OUTRO_SECONDS;
  for (const section of content.sections) {
    const lines = section.lines.filter((l) => l.trim().length > 0).length;
    total += lines * SECONDS_PER_LINE + SECTION_PADDING[section.type];
  }
  return Math.round(total);
}

/** Human-readable description of a plan for the lyric model. */
export function describePlan(plan: LyricPlan): string {
  const parts = plan.structure.map((s) => `${s.type.replace("_", "-")} (${s.lines} line${s.lines === 1 ? "" : "s"})`);
  return `${parts.join(", ")}. The music adds an instrumental intro and outro that you do not write. The whole song should be about ${plan.targetSeconds} seconds and never more than ${plan.maxSeconds} seconds, so keep lines short and leave room for the melody.`;
}

/**
 * Forces a lyric sheet into the plan: sections are matched to the plan in
 * order, each trimmed to its line budget, and anything beyond the plan's
 * length is dropped. Returns the content unchanged when it already fits.
 */
export function fitToBudget(content: LyricsContent, plan: LyricPlan): { content: LyricsContent; trimmed: boolean } {
  if (estimateDurationSeconds(content) <= plan.maxSeconds) return { content, trimmed: false };

  const sections: LyricSection[] = [];
  let cursor = 0;
  for (const slot of plan.structure) {
    // Prefer the next section of the same type; otherwise take whatever comes next.
    let idx = content.sections.findIndex((s, i) => i >= cursor && s.type === slot.type);
    if (idx === -1) idx = cursor < content.sections.length ? cursor : -1;
    if (idx === -1) break;
    const src = content.sections[idx]!;
    const lines = src.lines.filter((l) => l.trim().length > 0).slice(0, slot.lines);
    if (lines.length) sections.push({ type: slot.type, lines });
    cursor = idx + 1;
  }
  return { content: { ...content, sections: sections.length ? sections : content.sections.slice(0, 1) }, trimmed: true };
}

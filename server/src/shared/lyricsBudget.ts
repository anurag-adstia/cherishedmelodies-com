import { MAX_SONG_SECONDS } from "./plans.js";
import type { DurationOption, LyricSection, LyricsContent } from "./types.js";

/*
 * Mirrors client/src/lib/lyricsBudget.ts. Keep the two in sync: the client
 * shows the estimate and blocks approval; the server enforces it.
 */

/** Average length of one sung line at a typical 90–110 BPM pop tempo. */
export const SECONDS_PER_LINE = 3.6;

/** Instrumental lead-in / tail and section breathing room, in seconds. */
const SECTION_PADDING: Record<LyricSection["type"], number> = {
  intro: 5,
  verse: 1,
  pre_chorus: 0.5,
  chorus: 1,
  bridge: 1,
  outro: 5,
};

export interface LyricPlan {
  targetSeconds: number;
  maxSeconds: number;
  structure: { type: LyricSection["type"]; lines: number }[];
}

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

export function lyricPlanFor(duration: string): LyricPlan {
  return LYRIC_PLANS[duration as DurationOption] ?? LYRIC_PLANS.standard;
}

/** Estimated sung length of a lyric sheet, in seconds. */
export function estimateDurationSeconds(content: LyricsContent): number {
  let total = 0;
  for (const section of content.sections) {
    const lines = section.lines.filter((l) => l.trim().length > 0).length;
    total += lines * SECONDS_PER_LINE + SECTION_PADDING[section.type];
  }
  return Math.round(total);
}

/** Human-readable description of a plan for the lyric model. */
export function describePlan(plan: LyricPlan): string {
  const parts = plan.structure.map((s) => `${s.type.replace("_", "-")} (${s.lines} line${s.lines === 1 ? "" : "s"})`);
  return `${parts.join(", ")}; about ${plan.targetSeconds} seconds sung, never more than ${plan.maxSeconds} seconds.`;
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

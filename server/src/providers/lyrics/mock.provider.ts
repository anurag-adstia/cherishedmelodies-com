import type { LyricsContent, LyricSection } from "../../shared/types.js";
import type { LyricsProvider, LyricsRequest } from "./lyrics.provider.js";

/**
 * Deterministic stand-in for Claude so the full flow runs offline.
 * It splits the free-text story into "how we met", "a memory" and "a message",
 * then fills a fixed structure that follows the request's line budget.
 */
export class MockLyricsProvider implements LyricsProvider {
  readonly name = "mock";

  async generate({ song, previousVersions, note, plan }: LyricsRequest): Promise<LyricsContent> {
    const you = song.recipientName;
    const me = song.senderName;
    const { met, memory, message } = storyParts(song.story);
    const variant = previousVersions.length;
    const titles = [`Every Road Leads to ${you}`, `The Day I Met ${you}`, `Still Yours, ${you}`, `Written in Our Sky`];
    const title = titles[variant % titles.length]!;

    const chorus = [
      `${you}, you're the light in every room I'm in`,
      "Every ordinary day feels brand new again",
      `From ${memory} to right here, right now`,
      "I'd choose you again, and I'd choose you somehow",
    ];
    const verse1 = [
      `I still remember how it started, ${met}`,
      "A little hello, and the world rearranged",
      "I didn't know then what I know right now",
      "That every single road would lead to you",
    ];
    const verse2 = [
      `There's a picture in my mind of ${memory}`,
      "Laughing like the two of us had time to spare",
      `And for ${song.occasion.replace("_", " ")}, I want the world to know`,
      "You're the reason that my heart knows where to go",
    ];
    const preChorus = ["And if the years keep turning pages", "I'll keep writing you in every line"];
    const bridge = [note ? `${message} (${note.slice(0, 60)})` : message, `That's the truth I carry with me, ${you}`, "Through every season, near or far"];
    const intro = [`This one's for you, ${you}.`];
    const outro = [`${you}, this song was always yours.`, `Always, ${me}.`];

    let verses = 0;
    const sections: LyricSection[] = plan.structure.map((slot) => {
      const pool =
        slot.type === "intro" ? intro
        : slot.type === "verse" ? (verses++ === 0 ? verse1 : verse2)
        : slot.type === "pre_chorus" ? preChorus
        : slot.type === "chorus" ? chorus
        : slot.type === "bridge" ? bridge
        : outro;
      return { type: slot.type, lines: pool.slice(0, slot.lines) };
    });

    return { title, language: song.language, genre: song.genre, mood: song.mood, sections };
  }
}

function storyParts(story: string): { met: string; memory: string; message: string } {
  const sentences = story
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const met = sentences.find((x) => /\bmet\b|first time|first saw/i.test(x)) ?? sentences[0] ?? "";
  const memory = sentences.find((x) => x !== met && /remember|memory|trip|night|day|time/i.test(x)) ?? sentences[1] ?? sentences[0] ?? "";
  const message = sentences.length > 2 ? sentences[sentences.length - 1]! : "";
  return {
    met: firstClause(met, "like it was meant to be"),
    memory: firstClause(memory, "that first trip"),
    message: message.trim() || "You make every day special.",
  };
}

function firstClause(text: string, fallback: string): string {
  const cleaned = text.trim().replace(/\s+/g, " ");
  const clause = cleaned.split(/[.!?;\n]/)[0]?.trim() ?? "";
  if (!clause) return fallback;
  const lower = clause.charAt(0).toLowerCase() + clause.slice(1);
  return lower.length > 42 ? lower.slice(0, 40).replace(/\s+\S*$/, "").trimEnd() : lower;
}

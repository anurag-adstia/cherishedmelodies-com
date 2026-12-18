import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { env } from "../../config/env.js";
import { GenerationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { describePlan } from "../../shared/lyricsBudget.js";
import { LyricsContentSchema, type LyricsContent } from "../../shared/types.js";
import type { LyricsProvider, LyricsRequest } from "./lyrics.provider.js";

const LANGUAGE_GUIDE: Record<string, string> = {
  hindi: "Hindi, written in Romanized (Latin-script) Hindi, not Devanagari.",
  english: "English.",
  hinglish: "Hinglish: a natural, conversational mix of Hindi and English in Latin script, as spoken in Indian cities.",
  punjabi: "Punjabi, written in Romanized (Latin-script) Punjabi.",
  tamil: "Tamil, written in Romanized (Latin-script) Tamil.",
};

const SYSTEM_PROMPT = `You are a professional songwriter who writes personalized songs for real people.

Write original, emotionally engaging, singable lyrics based on the story you are given.

Rules:
1. Preserve the supplied names, dates and facts exactly. Do not invent significant relationship events. Pick the two or three most vivid details from the story; do not try to fit everything in.
2. Use natural, singable language. Verses tell the story with one concrete image per line; the chorus says the feeling plainly and names the person once. Write the chorus once and repeat it word for word every time it appears, so it works as the hook.
3. Match the requested language, genre and mood. Follow the language guide precisely.
4. Do not imitate a specific artist or copy any existing song.
5. Do not include instructions to a music model, stage directions or section labels inside the lyric lines.
6. Keep each line to 5–8 words and roughly the same length (about 6–9 syllables), with a light, natural rhyme (ABAB or AABB) and simple everyday words that are easy to sing. The songs are sung slowly and softly, so short lines with space between them sound better than dense ones. Avoid tongue-twisters and clusters of consonants.
7. LENGTH IS A HARD LIMIT. The brief gives a target and a maximum length; the song must come in under the maximum. Follow the section plan in the brief exactly: use only the listed sections, in that order, with at most the listed number of lines in each. Do not add an intro, outro, bridge or any extra lines; the music provides the instrumental intro and outro.
8. The title must be short and personal.
9. "vocals: surprise" means either voice; write lyrics that work for any singer.`;

export class ClaudeLyricsProvider implements LyricsProvider {
  readonly name = "claude";
  private readonly client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  async generate({ song, previousVersions, note, durationSeconds, plan }: LyricsRequest): Promise<LyricsContent> {
    const brief = {
      from: song.senderName,
      to: song.recipientName,
      relationship: `${song.recipientName} is the sender's ${song.relationship}`,
      occasion: song.occasion.replace("_", " "),
      storyInTheSendersWords: song.story,
      genre: song.genre,
      mood: song.mood,
      language: LANGUAGE_GUIDE[song.language] ?? song.language,
      languageCode: song.language,
      vocals: song.vocals,
      targetDurationSeconds: Math.min(durationSeconds, plan.maxSeconds),
      sectionPlan: describePlan(plan),
    };

    const parts: string[] = [`Write the song for this brief:\n${JSON.stringify(brief, null, 2)}`];
    if (previousVersions.length) {
      const last = previousVersions[previousVersions.length - 1]!;
      parts.push(
        `The user asked for a rewrite. Here is the previous version; produce a noticeably different song (new title, new imagery) rather than a light edit:\n${JSON.stringify(last)}`,
      );
    }
    if (note?.trim()) parts.push(`Specific instructions from the user for this version: ${note.trim()}`);
    parts.push(`Return the "language", "genre" and "mood" fields exactly as "${song.language}", "${song.genre}" and "${song.mood}".`);

    try {
      const response = await this.client.messages.parse({
        model: env.CLAUDE_MODEL,
        max_tokens: 8000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: parts.join("\n\n") }],
        output_config: { format: zodOutputFormat(LyricsContentSchema) },
      });

      if (response.stop_reason === "refusal") {
        throw new GenerationError("LYRICS_REFUSED", "The lyric model declined this request. Please adjust the story and try again.", false);
      }
      if (response.stop_reason === "max_tokens") {
        throw new GenerationError("LYRICS_TRUNCATED", "Lyrics were cut off before completion.", true);
      }
      const parsed = response.parsed_output;
      if (!parsed) throw new GenerationError("LYRICS_INVALID", "The lyric model returned an unreadable response.", true);

      // Zod already validated the shape; normalize to the exact option values the client expects.
      return { ...parsed, language: song.language, genre: song.genre, mood: song.mood };
    } catch (error) {
      if (error instanceof GenerationError) throw error;
      if (error instanceof Anthropic.RateLimitError) throw new GenerationError("LYRICS_RATE_LIMITED", "Lyric generation is busy. Please retry shortly.", true);
      if (error instanceof Anthropic.AuthenticationError) throw new GenerationError("LYRICS_AUTH", "Lyric provider credentials are invalid.", false);
      if (error instanceof Anthropic.BadRequestError) throw new GenerationError("LYRICS_BAD_REQUEST", error.message, false);
      if (error instanceof Anthropic.APIError) {
        logger.error({ status: error.status, message: error.message }, "Claude API error");
        throw new GenerationError("LYRICS_PROVIDER_ERROR", "Lyric provider error.", (error.status ?? 500) >= 500);
      }
      if (error instanceof Anthropic.APIConnectionError) throw new GenerationError("LYRICS_NETWORK", "Could not reach the lyric provider.", true);
      throw error;
    }
  }
}

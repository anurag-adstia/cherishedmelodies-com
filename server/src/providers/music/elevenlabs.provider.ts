import { env } from "../../config/env.js";
import { GenerationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { LyricsContent, SongBrief } from "../../shared/types.js";
import type { MusicProvider, MusicRequest, MusicResult } from "./music.provider.js";

const BASE_URL = "https://api.elevenlabs.io";
const MAX_AUDIO_BYTES = 60 * 1024 * 1024;
const SECTION_MIN_MS = 3000;
const SECTION_MAX_MS = 120_000;

const GENRE_STYLES: Record<string, string[]> = {
  pop: ["pop", "catchy", "polished production", "radio-ready"],
  country: ["country", "storytelling", "acoustic guitar", "pedal steel"],
  rock: ["rock", "electric guitar", "live drums", "energetic"],
  rnb: ["r&b", "smooth", "soulful vocals", "groove"],
  jazz: ["jazz", "swing", "piano and upright bass", "brushed drums"],
  gospel: ["gospel", "choir harmonies", "organ", "uplifting"],
  rap: ["rap", "rhythmic verses", "tight drums", "confident delivery"],
  hiphop: ["hip-hop", "boom bap drums", "rhythmic flow", "808 bass"],
};

const MOOD_STYLES: Record<string, string[]> = {
  romantic: ["romantic", "tender", "heartfelt"],
  happy: ["uplifting", "joyful", "bright"],
  emotional: ["emotional", "moving", "cinematic"],
  nostalgic: ["nostalgic", "wistful", "warm"],
  energetic: ["energetic", "driving", "anthemic"],
};

const VOCAL_STYLES: Record<string, string[]> = {
  male: ["male vocals", "clear lead vocal"],
  female: ["female vocals", "clear lead vocal"],
  surprise: ["expressive lead vocal"],
};

const LANGUAGE_STYLES: Record<string, string[]> = {
  hindi: ["hindi lyrics", "sung in hindi"],
  english: ["english lyrics"],
  hinglish: ["hinglish lyrics", "hindi and english"],
  punjabi: ["punjabi lyrics", "sung in punjabi"],
  tamil: ["tamil lyrics", "sung in tamil"],
};

const SECTION_LABELS: Record<string, string> = {
  intro: "Intro",
  verse: "Verse",
  pre_chorus: "Pre-Chorus",
  chorus: "Chorus",
  bridge: "Bridge",
  outro: "Outro",
};

/**
 * ElevenLabs Music: POST /v1/music returns the finished audio file directly.
 * We send a composition plan so the lyrics are passed section by section
 * instead of being buried in a free-text prompt.
 */
export class ElevenLabsMusicProvider implements MusicProvider {
  readonly name = "elevenlabs";

  async generate(input: MusicRequest, hooks?: { onStage?: (s: "composing" | "vocals") => Promise<void> | void }): Promise<MusicResult> {
    const model = env.ELEVENLABS_MUSIC_MODEL;
    const body: Record<string, unknown> = {
      model_id: model,
      composition_plan: model === "music_v1" ? buildV1Plan(input) : buildV2Plan(input),
      sign_with_c2pa: false,
    };

    await hooks?.onStage?.("composing");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.ELEVENLABS_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${BASE_URL}/v1/music?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": env.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timer);
      if ((error as Error).name === "AbortError") {
        throw new GenerationError("PROVIDER_TIMEOUT", "The music provider did not return audio within the allowed time.", true);
      }
      throw new GenerationError("PROVIDER_NETWORK", "Could not reach the music provider.", true);
    }

    if (!response.ok) {
      clearTimeout(timer);
      const text = await response.text().catch(() => "");
      logger.error({ status: response.status, body: text.slice(0, 2000) }, "ElevenLabs music request failed");
      if (response.status === 429) throw new GenerationError("RATE_LIMITED", "The music provider is rate limiting requests.", true);
      if (response.status === 401 || response.status === 403) throw new GenerationError("PROVIDER_AUTH", "Music provider credentials were rejected.", false);
      if (response.status === 422 || response.status === 400) throw new GenerationError("PROVIDER_REJECTED", "The music provider rejected the composition request.", false);
      throw new GenerationError("PROVIDER_ERROR", `Music provider returned ${response.status}.`, response.status >= 500);
    }

    await hooks?.onStage?.("vocals");

    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > MAX_AUDIO_BYTES) {
      clearTimeout(timer);
      throw new GenerationError("AUDIO_TOO_LARGE", "The generated audio exceeded the size limit.", false);
    }
    const audio = Buffer.from(await response.arrayBuffer());
    clearTimeout(timer);
    if (audio.length === 0) throw new GenerationError("EMPTY_AUDIO", "The music provider returned an empty file.", true);
    if (audio.length > MAX_AUDIO_BYTES) throw new GenerationError("AUDIO_TOO_LARGE", "The generated audio exceeded the size limit.", false);

    const songId = response.headers.get("song-id") ?? response.headers.get("x-song-id") ?? undefined;
    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim() || "audio/mpeg";

    return {
      audio,
      mimeType: contentType,
      fileExtension: contentType.includes("wav") ? "wav" : "mp3",
      providerJobId: songId,
      durationSeconds: input.durationSeconds,
    };
  }
}

function styles(song: SongBrief): string[] {
  return [
    ...(GENRE_STYLES[song.genre] ?? [song.genre]),
    ...(MOOD_STYLES[song.mood] ?? [song.mood]),
    ...(VOCAL_STYLES[song.vocals] ?? []),
    ...(LANGUAGE_STYLES[song.language] ?? []),
    "original composition",
  ];
}

const NEGATIVE_STYLES = ["low quality", "distorted", "off-key", "spoken word", "cover of an existing song"];

/** Splits the requested duration across sections, weighting choruses and verses more heavily. */
function sectionDurations(lyrics: LyricsContent, totalSeconds: number): number[] {
  const weights = lyrics.sections.map((s) => (s.type === "intro" || s.type === "outro" ? 0.6 : s.type === "pre_chorus" ? 0.8 : 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => clamp(Math.round(((w / sum) * totalSeconds) * 1000), SECTION_MIN_MS, SECTION_MAX_MS));
}

/** Only sung lines go to the model; the instrumental mock notes in parentheses are dropped. */
function sungLines(lines: string[]): string[] {
  return lines.map((l) => l.trim()).filter((l) => l && !/^\(.*\)$/.test(l)).map((l) => l.slice(0, 200)).slice(0, 30);
}

function buildV1Plan({ song, lyrics, durationSeconds }: MusicRequest) {
  const durations = sectionDurations(lyrics, durationSeconds);
  return {
    positive_global_styles: styles(song),
    negative_global_styles: NEGATIVE_STYLES,
    sections: lyrics.sections.map((section, i) => ({
      section_name: sectionName(lyrics, i),
      positive_local_styles: section.type === "chorus" ? ["big hook", "memorable melody"] : section.type === "bridge" ? ["emotional lift", "key change"] : [],
      negative_local_styles: [],
      duration_ms: durations[i]!,
      lines: sungLines(section.lines),
    })),
  };
}

function buildV2Plan({ song, lyrics, durationSeconds }: MusicRequest) {
  const durations = sectionDurations(lyrics, durationSeconds);
  const base = styles(song);
  return {
    chunks: lyrics.sections.map((section, i) => ({
      text: [`[${sectionName(lyrics, i)}]`, ...sungLines(section.lines)].join("\n"),
      duration_ms: durations[i]!,
      positive_styles: i === 0 ? base : section.type === "chorus" ? ["big hook", "memorable melody"] : [],
      negative_styles: i === 0 ? NEGATIVE_STYLES : [],
      context_adherence: "high",
    })),
  };
}

function sectionName(lyrics: LyricsContent, index: number): string {
  const section = lyrics.sections[index]!;
  const base = SECTION_LABELS[section.type] ?? section.type;
  if (section.type !== "verse" && section.type !== "chorus") return base;
  const ordinal = lyrics.sections.slice(0, index + 1).filter((s) => s.type === section.type).length;
  return `${base} ${ordinal}`;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

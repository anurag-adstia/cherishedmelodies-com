import { env } from "../../config/env.js";
import { GenerationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { INSTRUMENTAL_INTRO_SECONDS, INSTRUMENTAL_OUTRO_SECONDS, SECONDS_PER_LINE, SECTION_PADDING } from "../../shared/lyricsBudget.js";
import type { LyricsContent, LyricSection, SongBrief } from "../../shared/types.js";
import type { MusicProvider, MusicRequest, MusicResult } from "./music.provider.js";

const BASE_URL = "https://api.elevenlabs.io";
const MAX_AUDIO_BYTES = 60 * 1024 * 1024;
const SECTION_MIN_MS = 3000;
const SECTION_MAX_MS = 120_000;

/*
 * Every song is a personal gift, so the baseline is soft and intimate:
 * gentle arrangements, a tender lead vocal, nothing loud or processed.
 * Genres colour that baseline rather than replace it.
 */
const BASE_STYLES = ["soft", "intimate", "gentle arrangement", "warm and clean mix", "slow to mid tempo", "natural vocals"];

const GENRE_STYLES: Record<string, string[]> = {
  pop: ["soft pop ballad", "gentle piano", "light acoustic guitar", "subtle strings", "light percussion"],
  country: ["soft country ballad", "fingerpicked acoustic guitar", "gentle pedal steel", "storytelling"],
  rock: ["soft rock ballad", "clean electric guitar", "gentle drums", "warm bass"],
  rnb: ["smooth r&b ballad", "soft keys", "slow groove", "silky vocals"],
  jazz: ["soft jazz ballad", "warm piano", "upright bass", "brushed drums", "late-night feel"],
  gospel: ["soft gospel ballad", "warm organ", "gentle choir harmonies", "soulful"],
  rap: ["melodic rap", "soft beat", "warm pads", "sung chorus", "laid-back delivery"],
  hiphop: ["mellow lo-fi hip-hop", "soft beat", "warm keys", "sung chorus", "laid-back flow"],
};

const MOOD_STYLES: Record<string, string[]> = {
  romantic: ["romantic", "tender", "heartfelt", "dreamy", "loving"],
  happy: ["warm", "joyful", "light", "smiling"],
  emotional: ["emotional", "moving", "delicate", "cinematic strings"],
  nostalgic: ["nostalgic", "wistful", "warm", "reflective"],
  energetic: ["bright", "uplifting", "upbeat but gentle"],
};

const VOCAL_STYLES: Record<string, string[]> = {
  male: ["soft male vocals", "warm tender voice", "breathy intimate delivery", "sung close to the mic"],
  female: ["soft female vocals", "sweet tender voice", "breathy intimate delivery", "sung close to the mic"],
  surprise: ["soft tender lead vocal", "breathy intimate delivery", "sung close to the mic"],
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

/** Gentle shape per section: no "big hook" or key change, which push the model toward loud choruses. */
function sectionStyles(type: string): string[] {
  switch (type) {
    case "intro":
      return ["soft instrumental lead-in", "gentle"];
    case "chorus":
      return ["warm memorable melody", "tender", "slight lift, still soft"];
    case "bridge":
      return ["quiet and intimate", "stripped back"];
    case "outro":
      return ["soft fade", "gentle"];
    default:
      return ["gentle", "intimate"];
  }
}

function styles(song: SongBrief): string[] {
  return [
    ...BASE_STYLES,
    ...(GENRE_STYLES[song.genre] ?? [song.genre]),
    ...(MOOD_STYLES[song.mood] ?? [song.mood]),
    ...(VOCAL_STYLES[song.vocals] ?? []),
    ...(LANGUAGE_STYLES[song.language] ?? []),
    "original composition",
  ];
}

const NEGATIVE_STYLES = [
  "low quality",
  "distorted",
  "off-key",
  "spoken word",
  "cover of an existing song",
  "aggressive",
  "shouting",
  "harsh vocals",
  "belting",
  "screaming",
  "loud",
  "heavy drums",
  "distorted guitar",
  "heavy autotune",
  "robotic vocals",
  "edm",
  "club",
  "noisy",
];

/** Only sung lines go to the model; the instrumental mock notes in parentheses are dropped. */
function sungLines(lines: string[]): string[] {
  return lines.map((l) => l.trim()).filter((l) => l && !/^\(.*\)$/.test(l)).map((l) => l.slice(0, 200)).slice(0, 30);
}

interface PlannedSection {
  name: string;
  type: LyricSection["type"];
  lines: string[];
  durationMs: number;
}

/**
 * Turns the lyric sheet into timed sections: a wordless instrumental intro,
 * the sung sections with time in proportion to how many lines they carry
 * (so nothing has to be rushed), and a wordless outro.
 */
function planSections(lyrics: LyricsContent, totalSeconds: number): PlannedSection[] {
  const sung = lyrics.sections
    .map((s, i) => ({ s, i, lines: sungLines(s.lines) }))
    .filter((x) => x.lines.length > 0 && x.s.type !== "intro" && x.s.type !== "outro");
  // Written intros/outros (older lyric sheets) still get sung inside the instrumental bookends.
  const writtenIntro = lyrics.sections.find((s) => s.type === "intro" && sungLines(s.lines).length);
  const writtenOutro = lyrics.sections.find((s) => s.type === "outro" && sungLines(s.lines).length);

  const introSec = INSTRUMENTAL_INTRO_SECONDS;
  const outroSec = INSTRUMENTAL_OUTRO_SECONDS;
  const available = Math.max(20, totalSeconds - introSec - outroSec);
  const wanted = sung.map((x) => x.lines.length * SECONDS_PER_LINE + SECTION_PADDING[x.s.type]);
  const wantedTotal = wanted.reduce((a, b) => a + b, 0) || 1;
  const scale = available / wantedTotal;

  const sections: PlannedSection[] = [
    { name: "Intro", type: "intro", lines: writtenIntro ? sungLines(writtenIntro.lines) : [], durationMs: introSec * 1000 },
    ...sung.map((x, k) => ({
      name: sectionName(lyrics, x.i),
      type: x.s.type,
      lines: x.lines,
      durationMs: clamp(Math.round(wanted[k]! * scale * 1000), SECTION_MIN_MS, SECTION_MAX_MS),
    })),
    { name: "Outro", type: "outro", lines: writtenOutro ? sungLines(writtenOutro.lines) : [], durationMs: outroSec * 1000 },
  ];
  return sections;
}

/** Exposed for inspection and tests: the composition plan for a request, without calling the API. */
export function buildCompositionPlan(input: MusicRequest, model: string = env.ELEVENLABS_MUSIC_MODEL) {
  return model === "music_v1" ? buildV1Plan(input) : buildV2Plan(input);
}

function buildV1Plan({ song, lyrics, durationSeconds }: MusicRequest) {
  return {
    positive_global_styles: styles(song),
    negative_global_styles: NEGATIVE_STYLES,
    sections: planSections(lyrics, durationSeconds).map((section) => ({
      section_name: section.name,
      positive_local_styles: section.lines.length ? sectionStyles(section.type) : ["instrumental", "no vocals", ...sectionStyles(section.type)],
      negative_local_styles: section.lines.length ? [] : ["vocals", "singing"],
      duration_ms: section.durationMs,
      lines: section.lines,
    })),
  };
}

function buildV2Plan({ song, lyrics, durationSeconds }: MusicRequest) {
  const base = styles(song);
  return {
    chunks: planSections(lyrics, durationSeconds).map((section, i) => ({
      text: [`[${section.name}${section.lines.length ? "" : " (instrumental)"}]`, ...section.lines].join("\n"),
      duration_ms: section.durationMs,
      positive_styles: i === 0 ? [...base, "instrumental", "no vocals"] : section.lines.length ? sectionStyles(section.type) : ["instrumental", "no vocals", ...sectionStyles(section.type)],
      negative_styles: i === 0 ? [...NEGATIVE_STYLES, "vocals", "singing"] : section.lines.length ? [] : ["vocals", "singing"],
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

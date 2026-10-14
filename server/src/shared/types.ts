import { z } from "zod";

/** Option sets shared with the client (client/src/lib/types.ts and options.ts). */
export const RELATIONSHIPS = ["husband", "wife", "boyfriend", "girlfriend", "children", "father", "mother", "sibling", "friend", "myself", "other"] as const;
export const GENRES = ["pop", "country", "rock", "rnb", "jazz", "gospel", "rap", "hiphop"] as const;
export const VOCALS = ["female", "male", "surprise"] as const;
/** Hard product rule: no song longer than two minutes, so there is no "extended" option. */
export const DURATIONS = ["short", "standard"] as const;
export const PLAN_IDS = ["short", "standard", "premium"] as const;
export const SECTION_TYPES = ["intro", "verse", "pre_chorus", "chorus", "bridge", "outro"] as const;

/* Not asked in the four-step funnel. Kept on the record with defaults so the
 * lyric and music prompts can still use them (a landing-page link can preset the occasion). */
export const OCCASIONS = ["birthday", "anniversary", "wedding", "proposal", "valentines", "friendship", "family", "memorial", "just_because"] as const;
export const MOODS = ["romantic", "happy", "emotional", "nostalgic", "energetic"] as const;
export const LANGUAGES = ["hindi", "english", "hinglish", "punjabi", "tamil"] as const;

export type Relationship = (typeof RELATIONSHIPS)[number];
export type Genre = (typeof GENRES)[number];
export type VocalPreference = (typeof VOCALS)[number];
export type DurationOption = (typeof DURATIONS)[number];
export type PlanId = (typeof PLAN_IDS)[number];
export type Occasion = (typeof OCCASIONS)[number];
export type Mood = (typeof MOODS)[number];
export type Language = (typeof LANGUAGES)[number];

export const LyricSectionSchema = z.object({
  type: z.enum(SECTION_TYPES),
  lines: z.array(z.string().min(1).max(200)).min(1).max(30),
});

export const LyricsContentSchema = z.object({
  title: z.string().min(1).max(120),
  language: z.enum(LANGUAGES),
  genre: z.enum(GENRES),
  mood: z.enum(MOODS),
  sections: z.array(LyricSectionSchema).min(1).max(16),
});

export type LyricsContent = z.infer<typeof LyricsContentSchema>;
export type LyricSection = z.infer<typeof LyricSectionSchema>;

export const STORY_MIN = 20;
export const STORY_MAX = 1500;

/**
 * What the client's four-step funnel sends:
 *   1. who it is for + first name, 2. genre + voice, 3. the story, 4. contact details.
 * The optional fields are defaults the client does not ask for.
 */
export const SongFormSchema = z.object({
  relationship: z.enum(RELATIONSHIPS),
  recipientName: z.string().trim().min(1).max(80),
  genre: z.enum(GENRES),
  vocals: z.enum(VOCALS),
  story: z.string().trim().min(STORY_MIN).max(STORY_MAX),
  contactEmail: z.string().trim().email().max(254),
  contactPhone: z.string().trim().max(32).optional().nullable(),
  occasion: z.enum(OCCASIONS).default("just_because"),
  mood: z.enum(MOODS).default("romantic"),
  language: z.enum(LANGUAGES).default("english"),
  duration: z.enum(DURATIONS).default("standard"),
});

export type SongFormInput = z.infer<typeof SongFormSchema>;

/** The song record as providers see it: the form plus who it is from. */
export interface SongBrief extends SongFormInput {
  senderName: string;
}

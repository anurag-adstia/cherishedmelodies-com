import {
  Cake,
  Camera,
  Church,
  Flame,
  Flower2,
  Gem,
  Guitar,
  Handshake,
  Headphones,
  Heart,
  House,
  Mic,
  MicVocal,
  Piano,
  Shuffle,
  Sparkles,
  Sun,
  Wheat,
  Zap,
  Droplet,
  type LucideIcon,
} from "lucide-react";
import type {
  DurationOption,
  Genre,
  Language,
  Mood,
  Occasion,
  PlanId,
  Relationship,
  VocalPreference,
} from "./types";

export interface Option<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
}

export const OCCASIONS: Option<Occasion>[] = [
  { value: "birthday", label: "Birthday", icon: Cake, description: "Celebrate another year of them." },
  { value: "anniversary", label: "Anniversary", icon: Gem, description: "Mark the years you have shared." },
  { value: "wedding", label: "Wedding", icon: Church, description: "A song for the big day." },
  { value: "proposal", label: "Proposal", icon: Flower2, description: "Ask the question in melody." },
  { value: "valentines", label: "Valentine's Day", icon: Heart, description: "Say it with a love song." },
  { value: "friendship", label: "Friendship", icon: Handshake, description: "For the friend who is always there." },
  { value: "family", label: "Family", icon: House, description: "For parents, siblings, and home." },
  { value: "memorial", label: "Memorial", icon: Flame, description: "Remember someone you have lost." },
  { value: "just_because", label: "Just because", icon: Sparkles, description: "No reason needed." },
];

export const RELATIONSHIPS: Option<Relationship>[] = [
  { value: "husband", label: "Husband" },
  { value: "wife", label: "Wife" },
  { value: "boyfriend", label: "Boyfriend" },
  { value: "girlfriend", label: "Girlfriend" },
  { value: "children", label: "Children" },
  { value: "father", label: "Father" },
  { value: "mother", label: "Mother" },
  { value: "sibling", label: "Sibling" },
  { value: "friend", label: "Friend" },
  { value: "myself", label: "Myself" },
  { value: "other", label: "Other" },
];

export const GENRES: Option<Genre>[] = [
  { value: "pop", label: "Pop", icon: MicVocal },
  { value: "country", label: "Country", icon: Wheat },
  { value: "rock", label: "Rock", icon: Guitar },
  { value: "rnb", label: "R&B", icon: Heart },
  { value: "jazz", label: "Jazz", icon: Piano },
  { value: "gospel", label: "Gospel", icon: Church },
  { value: "rap", label: "Rap", icon: Mic },
  { value: "hiphop", label: "Hip-Hop", icon: Headphones },
];

export const MOODS: Option<Mood>[] = [
  { value: "romantic", label: "Romantic", icon: Heart },
  { value: "happy", label: "Happy", icon: Sun },
  { value: "emotional", label: "Emotional", icon: Droplet },
  { value: "nostalgic", label: "Nostalgic", icon: Camera },
  { value: "energetic", label: "Energetic", icon: Zap },
];

export const LANGUAGES: Option<Language>[] = [
  { value: "hindi", label: "Hindi", description: "Romanized Hindi lyrics." },
  { value: "english", label: "English" },
  { value: "hinglish", label: "Hinglish", description: "A natural Hindi–English mix." },
  { value: "punjabi", label: "Punjabi", description: "Romanized Punjabi lyrics." },
  { value: "tamil", label: "Tamil", description: "Romanized Tamil lyrics." },
];

/** Languages offered in the funnel. The full LANGUAGES list stays for later. */
export const FUNNEL_LANGUAGES: Option<Language>[] = [
  { value: "english", label: "English" },
  { value: "hindi", label: "Hindi", description: "Romanized Hindi lyrics" },
];

export const VOCALS: Option<VocalPreference>[] = [
  { value: "female", label: "Female", icon: MicVocal },
  { value: "male", label: "Male", icon: Mic },
  { value: "surprise", label: "Surprise me", icon: Shuffle },
];

export const STORY_PROMPTS: { label: string; starter: string }[] = [
  { label: "How we met", starter: "We first met " },
  { label: "What I love about them", starter: "What I love most about them is " },
  { label: "A favorite memory", starter: "One memory I will never forget is " },
  { label: "They make me laugh", starter: "They always make me laugh when " },
  { label: "Our future", starter: "When I think about our future, " },
];

export const DURATIONS: Option<DurationOption>[] = [
  { value: "short", label: "Short", description: "About 1 minute" },
  { value: "standard", label: "Standard", description: "About 1½ minutes" },
];

/** Requested audio length per option. Standard lands around 1:20–1:35; nothing is ever generated beyond 120 seconds. */
export const DURATION_SECONDS: Record<DurationOption, number> = {
  short: 60,
  standard: 90,
};

export interface Plan {
  id: PlanId;
  name: string;
  priceMinor: number;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "short",
    name: "Short song",
    priceMinor: 19900,
    tagline: "A sweet one-minute surprise.",
    features: ["About 1 minute of audio", "Personalized lyrics", "One lyric revision", "MP3 download"],
  },
  {
    id: "standard",
    name: "Standard song",
    priceMinor: 39900,
    tagline: "Our most popular pick.",
    features: [
      "About 1½ minutes of audio",
      "Personalized lyrics",
      "One lyric revision",
      "MP3 download",
      "Private share link",
    ],
    highlighted: true,
  },
  {
    id: "premium",
    name: "Premium song",
    priceMinor: 69900,
    tagline: "The full production.",
    features: [
      "About 1½ minutes of audio",
      "Personalized lyrics",
      "Unlimited lyric revisions",
      "One extra audio version",
      "MP3 and WAV download",
      "Private share link",
    ],
  },
];

export const PLAN_FOR_DURATION: Record<DurationOption, PlanId> = {
  short: "short",
  standard: "standard",
};

export function labelFor<T extends string>(options: Option<T>[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

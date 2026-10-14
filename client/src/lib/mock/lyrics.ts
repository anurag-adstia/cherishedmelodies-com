import type { LyricsContent, Song } from "../types";
import { LYRIC_PLANS } from "../lyricsBudget";

/**
 * Deterministic, template-based lyric generator used in place of Claude.
 * It stitches the user's details into language-specific templates so the
 * preview feels personal without calling any backend.
 */

type Templates = {
  titles: string[];
  intro: string[];
  verse1: string[];
  preChorus: string[];
  chorus: string[];
  verse2: string[];
  bridge: string[];
  outro: string[];
};

interface Vars {
  you: string;
  me: string;
  met: string;
  memory: string;
  message: string;
  occasion: string;
}

const OCCASION_WORDS: Record<string, { en: string; hi: string }> = {
  birthday: { en: "your birthday", hi: "tera janamdin" },
  anniversary: { en: "our anniversary", hi: "apni saalgirah" },
  wedding: { en: "our wedding day", hi: "apni shaadi ka din" },
  proposal: { en: "this question", hi: "yeh sawaal" },
  valentines: { en: "this Valentine's", hi: "yeh Valentine" },
  friendship: { en: "our friendship", hi: "apni dosti" },
  family: { en: "our family", hi: "apna parivaar" },
  memorial: { en: "your memory", hi: "teri yaadein" },
  just_because: { en: "today", hi: "aaj ka din" },
};

const ENGLISH: Templates = {
  titles: ["Every Road Leads to {you}", "The Day I Met {you}", "Still Yours", "Written in Our Sky"],
  intro: ["Mm, {you}...", "This one's for you, {you}."],
  verse1: [
    "I still remember how it started, {met}",
    "A little hello, and the world rearranged",
    "I didn't know then what I know right now",
    "That every single road would lead to you",
  ],
  preChorus: ["And if the years keep turning pages", "I'll keep writing you in every line"],
  chorus: [
    "{you}, you're the light in every room I'm in",
    "Every ordinary day feels brand new again",
    "From {memory} to right here, right now",
    "I'd choose you again, and I'd choose you somehow",
  ],
  verse2: [
    "There's a picture in my mind of {memory}",
    "Laughing like the two of us had time to spare",
    "And on {occasion}, I want the world to know",
    "You're the reason that my heart knows where to go",
  ],
  bridge: ["{message}", "That's the truth I carry with me, {you}", "Through every season, near or far"],
  outro: ["{you}, this song was always yours.", "Always, {me}."],
};

const HINDI: Templates = {
  titles: ["{you}, Meri Roshni", "Tere Sang", "Pehli Mulaqat", "Har Din Tera"],
  intro: ["Hmm, {you}...", "Yeh geet tere liye hai, {you}."],
  verse1: [
    "Yaad hai mujhe woh pehla din, {met}",
    "Ek chhoti si baat se duniya badal gayi",
    "Tab kahaan pata tha ki aage kya hoga",
    "Ke har raasta tere paas hi le aayega",
  ],
  preChorus: ["Aur agar saal yun hi guzarte jaayein", "Main har pal mein tera naam likhta jaaun"],
  chorus: [
    "{you}, meri duniya mein tu hi roshni",
    "Tere sang poori hai har ek zindagi",
    "{memory} ki yaadein, woh pehli mulaqat",
    "Tere saath khoobsurat hai har din, har raat",
  ],
  verse2: [
    "Aankhon mein basi hai woh tasveer, {memory}",
    "Jab hum dono haste the bina kisi fikar",
    "Aaj {occasion} pe duniya ko bataana hai",
    "Tu hi mera ghar, tu hi mera thikaana hai",
  ],
  bridge: ["{message}", "Yehi sach hai jo dil mein rakhta hoon, {you}", "Har mausam mein, paas ho ya door"],
  outro: ["{you}, yeh geet hamesha tera tha.", "Hamesha, {me}."],
};

const HINGLISH: Templates = {
  titles: ["Tu Hi Tu, {you}", "Forever Tere Saath", "Our Story, Apni Kahani", "Dil Says {you}"],
  intro: ["Hey {you}...", "This one's for you, meri jaan."],
  verse1: [
    "Remember how it started, {met}",
    "Ek smile se shuru hui yeh kahani",
    "Didn't know back then ki kya hoga",
    "Par har raasta tere paas le aaya",
  ],
  preChorus: ["Aur agar time keeps moving on", "Main har line mein tera naam likhoon"],
  chorus: [
    "{you}, tu hi meri roshni, my only light",
    "Tere saath har din feels so right",
    "{memory} se lekar aaj tak",
    "I'd choose you again, bas tu hi tu, bas",
  ],
  verse2: [
    "Dil mein ek picture hai, {memory}",
    "Hum dono laughing like we had all the time",
    "Aaj {occasion} pe duniya ko batana hai",
    "You're my home, tu hi mera thikaana hai",
  ],
  bridge: ["{message}", "Yeh sach hai, {you}, I carry it with me", "Har season mein, near or far"],
  outro: ["{you}, yeh song was always yours.", "Always, {me}."],
};

const PUNJABI: Templates = {
  titles: ["{you}, Mera Pyaar", "Tere Naal", "Pehli Vaar", "Dil Da Geet"],
  intro: ["Oh {you}...", "Eh geet tere layi hai, {you}."],
  verse1: [
    "Yaad hai mainu oh pehla din, {met}",
    "Ik chhoti gal ne duniya badal ditti",
    "Odon ki pata si agge ki hona",
    "Ke har rasta tere kol le aana",
  ],
  preChorus: ["Te je saal eddan hi langde jaan", "Main har pal ch tera naa likhda jaan"],
  chorus: [
    "{you}, meri duniya di tu hi roshni",
    "Tere naal poori hai har ik zindagi",
    "{memory} diyan yaadan, oh pehli mulaqat",
    "Tere naal sohni hai har din, har raat",
  ],
  verse2: [
    "Akhaan ch vasi oh tasveer, {memory}",
    "Jadon assi hasde si bina fikar",
    "Ajj {occasion} te duniya nu dasna hai",
    "Tu hi mera ghar, tu hi mera thikaana hai",
  ],
  bridge: ["{message}", "Eho sach hai jo dil ch rakhda haan, {you}", "Har mausam ch, kol hove ya door"],
  outro: ["{you}, eh geet hamesha tera si.", "Hamesha, {me}."],
};

const TAMIL: Templates = {
  titles: ["{you}, En Oli", "Unnodu", "Mudhal Sandhippu", "Ovvoru Naalum Nee"],
  intro: ["Mm, {you}...", "Indha paadal unakkaga, {you}."],
  verse1: [
    "Andha mudhal naal ninaivil irukku, {met}",
    "Oru siriya vaarthai ulagatha maatriyadhu",
    "Appo theriyala enna nadakkum endru",
    "Ovvoru paadhaiyum unnidam kondu vandhadhu",
  ],
  preChorus: ["Varushangal ippadiye kadandhu ponaalum", "Ovvoru nodiyilum un peyar ezhudhuven"],
  chorus: [
    "{you}, en ulagin oli neeye",
    "Unnodu dhaan en vaazhkai muzhumai",
    "{memory} ninaivugal, andha mudhal sandhippu",
    "Unnodu azhagu ovvoru naalum, ovvoru iravum",
  ],
  verse2: [
    "Kangalil pathindha andha padam, {memory}",
    "Kavalai illaamal naam sirithom",
    "Indru {occasion} ulagukku solla vendum",
    "Nee dhaan en veedu, nee dhaan en idam",
  ],
  bridge: ["{message}", "Idhuve unmai, {you}, en manadhil", "Ovvoru paruvathilum, arugil irundhaalum thooram"],
  outro: ["{you}, indha paadal eppodhum unadhu.", "Eppodhum, {me}."],
};

const TEMPLATES: Record<string, Templates> = {
  english: ENGLISH,
  hindi: HINDI,
  hinglish: HINGLISH,
  punjabi: PUNJABI,
  tamil: TAMIL,
};

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function firstClause(text: string, fallback: string): string {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return fallback;
  const clause = cleaned.split(/[.!?;\n]/)[0].trim();
  const lower = clause.charAt(0).toLowerCase() + clause.slice(1);
  return lower.length > 42 ? lower.slice(0, 40).replace(/\s+\S*$/, "").trimEnd() : lower;
}

function fill(line: string, v: Vars): string {
  return line
    .replaceAll("{you}", v.you)
    .replaceAll("{me}", v.me)
    .replaceAll("{met}", v.met)
    .replaceAll("{memory}", v.memory)
    .replaceAll("{message}", v.message)
    .replaceAll("{occasion}", v.occasion);
}

type StoryInput = Pick<
  Song,
  "recipientName" | "senderName" | "story" | "occasion" | "language" | "genre" | "mood" | "vocals" | "relationship" | "duration"
>;

/** Splits the free-text story into the three slots the templates use. */
function storyParts(story: string) {
  const sentences = story
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const met = sentences.find((x) => /\bmet\b|first time|first saw/i.test(x)) ?? sentences[0] ?? "";
  const memory = sentences.find((x) => x !== met && /remember|memory|trip|night|day|time/i.test(x)) ?? sentences[1] ?? sentences[0] ?? "";
  const message = sentences.length > 2 ? sentences[sentences.length - 1] : "";
  return { met, memory, message };
}

export function generateMockLyrics(input: StoryInput, variant = 0): LyricsContent {
  const t = TEMPLATES[input.language] ?? ENGLISH;
  const isEnglish = input.language === "english";
  const occasion = OCCASION_WORDS[input.occasion] ?? OCCASION_WORDS.just_because;
  const parts = storyParts(input.story);

  const vars: Vars = {
    you: input.recipientName.trim() || "you",
    me: input.senderName.trim() || "me",
    met: firstClause(parts.met, isEnglish ? "like it was meant to be" : "jaise likha tha"),
    memory: firstClause(parts.memory, isEnglish ? "that first trip" : "woh pehla safar"),
    message: parts.message.trim() || (isEnglish ? "You make every day special." : "Tu har din ko khaas banati hai."),
    occasion: isEnglish || input.language === "hinglish" ? occasion.en : occasion.hi,
  };

  const seed = hash(`${input.recipientName}|${input.senderName}|${input.relationship}|${variant}`);

  // Follow the line budget for the requested length so the sung result
  // stays under the two-minute cap.
  const plan = LYRIC_PLANS[input.duration] ?? LYRIC_PLANS.standard;
  let verseCount = 0;
  const sections = plan.structure.map((slot) => {
    let pool: string[];
    switch (slot.type) {
      case "intro":
        pool = [pick(t.intro, seed)];
        break;
      case "verse":
        pool = verseCount++ === 0 ? t.verse1 : t.verse2;
        break;
      case "pre_chorus":
        pool = t.preChorus;
        break;
      case "chorus":
        pool = t.chorus;
        break;
      case "bridge":
        pool = t.bridge;
        break;
      case "outro":
        pool = t.outro;
        break;
    }
    return { type: slot.type, lines: pool.slice(0, slot.lines).map((l) => fill(l, vars)) };
  });

  return {
    title: fill(pick(t.titles, seed + variant), vars),
    language: input.language,
    genre: input.genre,
    mood: input.mood,
    sections,
  };
}

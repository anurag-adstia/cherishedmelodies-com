import type { Song, User } from "../types";
import { generateMockLyrics } from "./lyrics";

export const MOCK_USER: User = {
  id: "usr_demo",
  name: "Rahul Sharma",
  email: "rahul@example.com",
  avatarInitials: "RS",
  credits: 1,
  memberSince: "2026-08-02T10:00:00.000Z",
};

export const SAMPLE_AUDIO_URLS = [
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
];

const daysAgo = (n: number, h = 0) =>
  new Date(Date.now() - n * 86400000 - h * 3600000).toISOString();

type SeedBase = Pick<Song, "id" | "recipientName" | "relationship" | "genre" | "vocals" | "story"> &
  Partial<Pick<Song, "occasion" | "mood" | "language" | "duration" | "shareToken" | "title">>;

function baseSong(seed: SeedBase, createdAt: string): Song {
  return {
    userId: MOCK_USER.id,
    senderName: MOCK_USER.name.split(" ")[0],
    contactEmail: MOCK_USER.email,
    contactPhone: "+91 98765 43210",
    occasion: "just_because",
    mood: "romantic",
    language: "english",
    duration: "standard",
    title: null,
    status: "DRAFT",
    lyrics: [],
    jobs: [],
    assets: [],
    payments: [],
    shareToken: null,
    createdAt,
    updatedAt: createdAt,
    ...seed,
  };
}

function completedSong(seed: SeedBase, createdAt: string, audioIndex: number): Song {
  const song = baseSong(seed, createdAt);
  const content = generateMockLyrics(song);
  song.title = song.title ?? content.title;
  song.status = "COMPLETED";
  song.lyrics = [{ id: `lyr_${song.id}_1`, version: 1, content, approved: true, createdAt }];
  const planId = song.duration === "short" ? "short" : "standard";
  song.payments = [
    {
      id: `pay_${song.id}`,
      provider: "razorpay",
      providerPaymentId: `pay_R${song.id.slice(-6).toUpperCase()}`,
      planId,
      amountMinor: planId === "short" ? 19900 : 39900,
      currency: "INR",
      status: "PAID",
      createdAt,
    },
  ];
  const completedAt = new Date(new Date(createdAt).getTime() + 95000).toISOString();
  song.jobs = [
    {
      id: `job_${song.id}`,
      provider: "elevenlabs",
      providerJobId: `el_${song.id.slice(-8)}`,
      status: "COMPLETED",
      stage: "done",
      attempt: 1,
      startedAt: createdAt,
      completedAt,
      createdAt,
    },
  ];
  song.assets = [
    {
      id: `ast_${song.id}`,
      assetType: "audio",
      url: SAMPLE_AUDIO_URLS[audioIndex % SAMPLE_AUDIO_URLS.length],
      mimeType: "audio/mpeg",
      sizeBytes: 2_950_000 + audioIndex * 120_000,
      durationSeconds: song.duration === "short" ? 62 : 116,
      createdAt: completedAt,
    },
  ];
  return song;
}

export const SEED_SONGS: Song[] = [
  completedSong(
    {
      id: "song_priya_anniv",
      recipientName: "Priya",
      relationship: "wife",
      occasion: "anniversary",
      genre: "pop",
      vocals: "male",
      mood: "emotional",
      story:
        "We met at college during our first year, in the library of all places. Our first trip together was to Manali and it snowed the morning we left. You make every day of my life special.",
      shareToken: "shr_priya2026",
    },
    daysAgo(3, 4),
    0,
  ),
  completedSong(
    {
      id: "song_maa_bday",
      recipientName: "Maa",
      relationship: "mother",
      occasion: "birthday",
      genre: "jazz",
      vocals: "female",
      mood: "nostalgic",
      duration: "short",
      story:
        "You have known me since before I knew myself. I remember Sunday mornings with parathas and old Kishore Kumar songs on the radio. Everything good in me started with you.",
    },
    daysAgo(12, 2),
    1,
  ),
  completedSong(
    {
      id: "song_arjun_friend",
      recipientName: "Arjun",
      relationship: "friend",
      occasion: "friendship",
      genre: "hiphop",
      vocals: "surprise",
      mood: "energetic",
      story:
        "We met in a hostel corridor fighting over the last cup of chai. The Goa trip where the scooter broke down and we walked for two hours singing. Ten years, zero regrets, brother.",
    },
    daysAgo(25, 6),
    2,
  ),
  (() => {
    const createdAt = daysAgo(1, 5);
    const song = baseSong(
      {
        id: "song_dadaji_memorial",
        title: "Teri Yaadein",
        recipientName: "Dadaji",
        relationship: "other",
        occasion: "memorial",
        genre: "gospel",
        vocals: "male",
        mood: "emotional",
        language: "hindi",
        story:
          "You taught me to ride a bicycle in the lane behind our house. I remember evening walks to the temple, and the toffee you always kept in your kurta pocket for me. I still hear your voice when I need advice.",
      },
      createdAt,
    );
    song.status = "FAILED";
    song.lyrics = [
      {
        id: "lyr_dadaji_1",
        version: 1,
        content: {
          title: "Teri Yaadein",
          language: "hindi",
          genre: "gospel",
          mood: "emotional",
          sections: [
            { type: "intro", lines: ["Hmm, Dadaji..."] },
            {
              type: "verse",
              lines: [
                "Woh gali yaad hai jahan cycle sikhaayi thi",
                "Girte sambhalte, haath tumne thaami thi",
                "Mandir ki seedhiyan, shaam ki woh baatein",
                "Kurte ki jeb mein hamesha ek toffee",
              ],
            },
            {
              type: "chorus",
              lines: [
                "Dadaji, teri yaadein saath hain mere",
                "Har mod pe sunta hoon awaaz teri",
                "Tu gaya nahi, bas thoda door hai",
                "Mere dil mein tera hi noor hai",
              ],
            },
            { type: "outro", lines: ["Dadaji, yeh geet tumhare liye.", "Hamesha, Rahul."] },
          ],
        },
        approved: true,
        createdAt,
      },
    ];
    song.jobs = [
      {
        id: "job_dadaji_1",
        provider: "elevenlabs",
        providerJobId: "el_7f3a9c21",
        status: "FAILED",
        stage: "vocals",
        attempt: 1,
        errorCode: "PROVIDER_TIMEOUT",
        errorMessage: "The music provider did not return audio within the allowed time.",
        startedAt: daysAgo(1, 4),
        completedAt: daysAgo(1, 3),
        createdAt: daysAgo(1, 4),
      },
    ];
    song.payments = [
      {
        id: "pay_dadaji",
        provider: "razorpay",
        providerPaymentId: "pay_RDADAJI01",
        planId: "standard",
        amountMinor: 39900,
        currency: "INR",
        status: "PAID",
        createdAt,
      },
    ];
    song.updatedAt = daysAgo(1, 3);
    return song;
  })(),
  baseSong(
    {
      id: "song_neha_proposal",
      recipientName: "Neha",
      relationship: "girlfriend",
      occasion: "proposal",
      genre: "rnb",
      vocals: "male",
      story:
        "We met at a mutual friend's wedding in Jaipur. You were the only one who didn't dance. I remember midnight drives on the Outer Ring Road with the windows down. Will you marry me?",
    },
    daysAgo(0, 2),
  ),
];

export interface AdminStats {
  totalUsers: number;
  totalOrders: number;
  revenueMinor: number;
  songsGenerated: number;
  successRate: number;
  failedJobs: number;
  avgGenerationSeconds: number;
  providerCostMinor: number;
  refundsMinor: number;
  avgAttemptsPerSong: number;
}

export const ADMIN_STATS: AdminStats = {
  totalUsers: 1284,
  totalOrders: 913,
  revenueMinor: 913 * 36400,
  songsGenerated: 872,
  successRate: 0.954,
  failedJobs: 41,
  avgGenerationSeconds: 97,
  providerCostMinor: 872 * 2740,
  refundsMinor: 19 * 39900,
  avgAttemptsPerSong: 1.18,
};

export interface AdminOrder {
  id: string;
  customer: string;
  recipient: string;
  relationship: string;
  plan: string;
  amountMinor: number;
  status: "COMPLETED" | "GENERATING" | "FAILED" | "REFUNDED" | "AWAITING_PAYMENT";
  createdAt: string;
  attempts: number;
}

export const ADMIN_ORDERS: AdminOrder[] = [
  { id: "ord_9f21", customer: "Ananya K.", recipient: "Vikram", relationship: "Husband", plan: "Standard", amountMinor: 39900, status: "COMPLETED", createdAt: daysAgo(0, 1), attempts: 1 },
  { id: "ord_9f1e", customer: "Dev P.", recipient: "Sana", relationship: "Girlfriend", plan: "Premium", amountMinor: 69900, status: "GENERATING", createdAt: daysAgo(0, 1), attempts: 1 },
  { id: "ord_9f1a", customer: "Meera S.", recipient: "Papa", relationship: "Father", plan: "Short", amountMinor: 19900, status: "COMPLETED", createdAt: daysAgo(0, 3), attempts: 2 },
  { id: "ord_9f12", customer: "Kabir R.", recipient: "Ishita", relationship: "Wife", plan: "Standard", amountMinor: 39900, status: "FAILED", createdAt: daysAgo(0, 5), attempts: 3 },
  { id: "ord_9f0c", customer: "Rahul S.", recipient: "Dadaji", relationship: "Other", plan: "Standard", amountMinor: 39900, status: "FAILED", createdAt: daysAgo(1, 5), attempts: 1 },
  { id: "ord_9efa", customer: "Tanvi M.", recipient: "Aarav", relationship: "Boyfriend", plan: "Premium", amountMinor: 69900, status: "COMPLETED", createdAt: daysAgo(1, 8), attempts: 1 },
  { id: "ord_9ee3", customer: "Rohan G.", recipient: "Nani", relationship: "Other", plan: "Standard", amountMinor: 39900, status: "REFUNDED", createdAt: daysAgo(2, 1), attempts: 3 },
  { id: "ord_9ed7", customer: "Simran B.", recipient: "Harleen", relationship: "Sibling", plan: "Short", amountMinor: 19900, status: "COMPLETED", createdAt: daysAgo(2, 6), attempts: 1 },
  { id: "ord_9ec0", customer: "Aditya N.", recipient: "Riya", relationship: "Friend", plan: "Standard", amountMinor: 39900, status: "AWAITING_PAYMENT", createdAt: daysAgo(2, 9), attempts: 0 },
  { id: "ord_9eb4", customer: "Pooja V.", recipient: "Mummy", relationship: "Mother", plan: "Standard", amountMinor: 39900, status: "COMPLETED", createdAt: daysAgo(3, 2), attempts: 1 },
];

export interface AdminFailedJob {
  id: string;
  songId: string;
  provider: string;
  errorCode: string;
  errorMessage: string;
  attempts: number;
  failedAt: string;
  paid: boolean;
}

export const ADMIN_FAILED_JOBS: AdminFailedJob[] = [
  { id: "job_c81a", songId: "ord_9f12", provider: "elevenlabs", errorCode: "LYRIC_ADHERENCE_LOW", errorMessage: "Generated vocals drifted from supplied lyrics in chorus 2.", attempts: 3, failedAt: daysAgo(0, 4), paid: true },
  { id: "job_7f3a", songId: "ord_9f0c", provider: "elevenlabs", errorCode: "PROVIDER_TIMEOUT", errorMessage: "No audio returned within 180 s.", attempts: 1, failedAt: daysAgo(1, 3), paid: true },
  { id: "job_5d02", songId: "ord_9ee3", provider: "elevenlabs", errorCode: "RATE_LIMITED", errorMessage: "429 from provider after 3 retries with backoff.", attempts: 3, failedAt: daysAgo(2, 0), paid: true },
  { id: "job_41be", songId: "ord_9e77", provider: "elevenlabs", errorCode: "UNSUPPORTED_LANGUAGE", errorMessage: "Requested language not supported by selected model.", attempts: 1, failedAt: daysAgo(4, 7), paid: false },
];

export const ADMIN_DAILY: { day: string; orders: number; revenueMinor: number; costMinor: number }[] = Array.from(
  { length: 14 },
  (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000);
    const orders = 48 + Math.round(22 * Math.sin(i / 2) + (i % 3) * 5);
    return {
      day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      orders,
      revenueMinor: orders * 36400,
      costMinor: orders * 2740,
    };
  },
);

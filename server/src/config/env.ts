import "dotenv/config";
import { z } from "zod";

const csv = z
  .string()
  .default("")
  .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean));

const bool = (def: string) => z.string().default(def).transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PUBLIC_URL: z.string().url().default("http://localhost:4000"),
  CLIENT_ORIGIN: csv,
  // When true the Next.js client is served from this process too: one app, one port.
  SERVE_CLIENT: bool("true"),
  CLIENT_DIR: z.string().default("../client"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("30d"),

  DATA_FILE: z.string().default("./data/db.json"),
  LOCAL_STORAGE_DIR: z.string().default("./storage"),
  DOWNLOAD_URL_TTL_SECONDS: z.coerce.number().int().min(60).default(900),

  // When false (the default for now) songs can be generated right after lyric approval, no checkout needed.
  REQUIRE_PAYMENT: bool("false"),

  GENERATION_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(2),
  GENERATION_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(3),

  LYRICS_PROVIDER: z.enum(["mock", "claude"]).default("mock"),
  ANTHROPIC_API_KEY: z.string().optional(),
  CLAUDE_MODEL: z.string().default("claude-opus-5-5"),
  MAX_LYRIC_VERSIONS: z.coerce.number().int().min(1).default(4),

  MUSIC_PROVIDER: z.enum(["mock", "elevenlabs"]).default("mock"),
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_MUSIC_MODEL: z.enum(["music_v1", "music_v2", "music_v2_5"]).default("music_v1"),
  ELEVENLABS_TIMEOUT_MS: z.coerce.number().int().positive().default(240_000),

  // Funnel checkout (song preview page). mock = a test checkout that marks the order paid at once.
  CHECKOUT_PROVIDER: z.enum(["mock", "stripe"]).default("mock"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  /** Seconds of the song the free preview plays. */
  PREVIEW_SECONDS: z.coerce.number().int().min(10).default(90),
  /** The "Ready in 30 minutes" Christmas option shows until this time. */
  CHRISTMAS30_UNTIL: z.string().default("2026-12-25T05:00:00Z"),
  /** Popup sign-ups get this discount at checkout (matched by email). */
  WELCOME_DISCOUNT_PERCENT: z.coerce.number().int().min(0).max(90).default(10),
  WELCOME_DISCOUNT_CODE: z.string().default("WELCOME10"),

  PAYMENT_PROVIDER: z.enum(["mock", "razorpay"]).default("mock"),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  EMAIL_DRIVER: z.enum(["log", "resend"]).default("log"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Cherished Melodies <hello@cherishedmelodies.com>"),

  ADMIN_EMAILS: csv,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";

/** Fail fast on provider combinations that cannot work. */
export function assertProviderConfig(): void {
  const problems: string[] = [];
  if (env.LYRICS_PROVIDER === "claude" && !env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    // The Anthropic SDK can also pick up an `ant auth login` profile, so only warn here.
    console.warn("LYRICS_PROVIDER=claude but ANTHROPIC_API_KEY is unset; relying on SDK credential resolution.");
  }
  if (env.MUSIC_PROVIDER === "elevenlabs" && !env.ELEVENLABS_API_KEY) problems.push("ELEVENLABS_API_KEY is required for MUSIC_PROVIDER=elevenlabs");
  if (env.PAYMENT_PROVIDER === "razorpay" && (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET)) {
    problems.push("RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are required for PAYMENT_PROVIDER=razorpay");
  }
  if (env.CHECKOUT_PROVIDER === "stripe" && !env.STRIPE_SECRET_KEY) problems.push("STRIPE_SECRET_KEY is required for CHECKOUT_PROVIDER=stripe");
  if (isProd && env.CHECKOUT_PROVIDER === "mock" && env.MUSIC_PROVIDER !== "mock") problems.push("CHECKOUT_PROVIDER=mock would give real songs away free in production");
  if (env.EMAIL_DRIVER === "resend" && !env.RESEND_API_KEY) problems.push("RESEND_API_KEY is required for EMAIL_DRIVER=resend");
  if (isProd && env.MUSIC_PROVIDER === "mock") problems.push("The mock music provider must not be used in production");
  if (isProd && env.REQUIRE_PAYMENT && env.PAYMENT_PROVIDER === "mock") problems.push("The mock payment provider must not be used in production");
  if (problems.length) throw new Error(`Invalid provider configuration:\n  ${problems.join("\n  ")}`);
}

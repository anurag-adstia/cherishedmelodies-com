# Melody for Two (melodyfortwo.com)

An AI-powered platform that turns a user's personal story into a fully produced, personalized song. Users share names, memories, an occasion, and musical preferences. The platform generates original lyrics with Claude, produces vocals and music through an AI music-generation API, and delivers a downloadable audio file.

> Status: frontend prototype on mock data (not yet wired to the API). `server/` is a working API: story in, lyrics and audio out. It needs only Node: records are kept in a local JSON file and audio on disk, with mock drivers for every external service. Payments exist but are switched off while we test song quality. PostgreSQL, Redis and S3 come later.

## Repository layout

```text
music-generation/
├── client/   # Next.js 16 + TypeScript + Tailwind frontend (mock data, no backend calls yet) — see client/README.md
├── server/   # Express 5 + Zod backend, JSON-file store for now (API + in-process generation) — see server/README.md
└── README.md
```

Client and server deploy as **one app**: the Express process serves the API under `/api` and hands every other request to Next.js (Next's custom-server mode), so the site and API share one port and one origin.

Run it (no database needed; see `server/README.md` for the generate-a-song walkthrough):

```bash
npm run install:all                   # installs client/ and server/
cp server/.env.example server/.env
npm run dev                           # site + API on http://localhost:4000
```

Deploy:

```bash
npm run install:all
npm run build                         # next build (client) + tsc (server)
npm start                             # NODE_ENV=production, one process on $PORT
```

With Docker (one image, one container):

```bash
docker compose --env-file server/.env up --build   # serves on http://localhost:4000
```

The image runs in production mode, so `server/.env` needs real music and payment providers (or `REQUIRE_PAYMENT=false`) and a public `API_PUBLIC_URL`. Records and audio live in the `app-data` volume at `/data`. On Coolify, paste `server/.env` into Environment Variables (then set `API_PUBLIC_URL` to the live domain); `docker-compose.yml` lists every variable, which is what makes Coolify pass them into the container. On a host without Compose: `docker build -t melodyfortwo .` then `docker run -p 4000:4000 --env-file server/.env -e NODE_ENV=production -e DATA_FILE=/data/db.json -e LOCAL_STORAGE_DIR=/data/storage -v melodyfortwo-data:/data melodyfortwo`. `NEXT_PUBLIC_*` values are baked in at build time; change them with `--build-arg`.

Set `SERVE_CLIENT=false` in `server/.env` to run the API alone (then run `client` with `npm run dev` and `NEXT_PUBLIC_API_URL=http://localhost:4000`).

## How it works

1. **Collect the story.** A multi-step form gathers occasion, names, relationship, how they met, special memories, personal message, genre, mood, language (Hindi / English / Hinglish / others), vocal preference, and duration.
2. **Generate lyrics (Claude).** The backend sends the story to Claude and receives structured JSON lyrics: title plus sections (intro, verse, pre-chorus, chorus, bridge, outro). Output is validated with Zod before being saved.
3. **Preview and approve.** The user reviews the lyrics, edits them, or requests a rewrite. One revision is included; extra revisions may be charged.
4. **Pay.** Checkout runs through Razorpay (India) or Stripe. Payment is verified server-side via signed webhooks.
5. **Generate music (async).** A background job (in-process for now, BullMQ later) builds a composition plan from the approved lyrics and calls the music provider. The API returns the queued song immediately; the frontend polls for progress.
6. **Store and deliver.** Audio is uploaded to a private S3 bucket, the song is marked `COMPLETED`, the user gets a short-lived presigned download URL, and an email notification is sent.

Lyric generation and music generation are deliberately **separate services** so the music provider can be swapped without touching the rest of the app.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Auth | Auth.js or a managed auth provider |
| Backend | Node.js, TypeScript, NestJS or Express |
| Lyrics | Claude API (`@anthropic-ai/sdk`), model id via env var |
| Music | ElevenLabs Music API (primary), behind a `MusicProvider` interface |
| Database | PostgreSQL with Prisma or Drizzle |
| Jobs | BullMQ + Redis |
| Storage / CDN | Amazon S3, CloudFront later |
| Payments | Razorpay (India), Stripe (international) |
| Email | Amazon SES or Resend |
| Hosting | AWS ECS/Fargate or any Node-compatible host |
| Monitoring | Sentry + structured logs |

### Music provider evaluation

| Provider | Official API | Vocals | Notes |
|---|---|---|---|
| ElevenLabs Music | Yes | Yes | Primary pick. `POST /v1/music`, supports `composition_plan` with per-section lyrics. Verify Hindi singing quality and lyric adherence before launch. |
| Suno | Verify | Yes | Benchmark only. Avoid unofficial third-party APIs as the sole option. |
| Udio | Verify | Yes | No public API at last check. |
| Mubert | Yes | Mostly instrumental | Useful later for instrumentals, jingles, background music. |
| Stable Audio | Verify | Instrumental | Not a fit for sung songs. |

## Architecture

```text
User → Next.js → Node API → PostgreSQL / Payment gateway
                       ↓
                 BullMQ + Redis
                       ↓
                  Song worker → Claude (lyrics) → Music API (audio)
                       ↓
                   S3 (private) → presigned URL / CloudFront → user + email
```

Planned backend module structure: `auth`, `users`, `songs`, `lyrics`, `payments`, `music`, `notifications`, `admin`, with provider adapters in `providers/claude.provider.ts` and `providers/music/elevenlabs.provider.ts`.

### Provider abstraction

```ts
interface MusicProvider {
  generate(input: MusicGenerationInput): Promise<MusicGenerationResult>;
  getStatus(providerJobId: string): Promise<MusicGenerationResult>;
}
```

## Data model (target: PostgreSQL; today a JSON file with the same records)

Core tables: `users`, `songs`, `song_lyrics` (versioned, `approved` flag), `generation_jobs`, `payments`, `song_assets`.

Song status lifecycle:

```text
DRAFT → LYRICS_GENERATED → AWAITING_PAYMENT → QUEUED → GENERATING → COMPLETED | FAILED | CANCELLED
```

Audio lives in S3, never in the database. Object keys use opaque ids only (`songs/<user-id>/<song-id>/final.mp3`).

## API surface

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, GET `/api/auth/me` | JWT auth |
| POST | `/api/generate` | One shot: story in, lyrics written and approved, audio queued |
| POST | `/api/songs` | Create a song draft |
| GET / PATCH / DELETE | `/api/songs/:id` | Song status and details, edit, delete |
| POST | `/api/songs/:id/lyrics` | Generate or rewrite lyrics (new version) |
| GET | `/api/songs/:id/lyrics` | List lyric versions |
| PATCH | `/api/songs/:id/lyrics/:version` | Edit lyrics |
| POST | `/api/songs/:id/lyrics/approve` | Approve a version |
| POST | `/api/songs/:id/generate` | Queue audio generation (approves latest lyrics if needed) |
| POST | `/api/songs/:id/regenerate` | Request a new audio version |
| POST | `/api/songs/:id/retry` | Retry a failed generation |
| GET | `/api/songs/:id/download` | Signed download URL |
| POST | `/api/songs/:id/share`, GET `/api/share/:token` | Private share link and public view |
| GET | `/api/users/me/songs` | List the user's songs |
| POST | `/api/songs/:id/checkout`, `/api/songs/:id/payments/verify` | Payments (off until `REQUIRE_PAYMENT=true`) |
| POST | `/api/webhooks/payments` | Payment webhooks |
| POST | `/api/webhooks/music` | Provider callbacks, if supported |
| GET | `/api/admin/*` | Ops stats, orders, failed jobs, retry, refund |

Every song endpoint must verify that the authenticated user owns the song.

## Song length limit

**A standard song should land between 1:20 and 1:35, and no generated song may ever exceed 2 minutes (120 s).** This shapes the lyrics, not just the audio request:

- Plans: Short ≈ 60 s, Standard ≈ 90 s requested (target 1:28, max 1:35). There is no longer option.
- The music API request sends `music_length_ms = 90000` for Standard and never more than 120000.
- Lyrics are written to a line budget per length (≈5 s per sung line for a slow, soft delivery; the music plan adds an 8 s instrumental intro and a 6 s outro with no lyrics, and gives each sung section time in proportion to its line count so nothing is rushed):
  - Short (≈50 s): verse 4 · chorus 3 (7 lines)
  - Standard (≈90 s): verse 4 · chorus 3 · verse 4 · chorus 3 (14 lines, ≈1:28 estimated)
  - Lines are 5–8 words with an even syllable count; the chorus repeats word for word.
- The Claude system prompt must state the target length, the max, and the per-section line counts, and must be asked to return only that structure.
- The backend validates the returned lyrics against the budget (`estimateDurationSeconds`) before saving, and the UI blocks approval when an edit pushes the estimate over the cap.

## Engineering rules

- **Async generation.** Never hold an HTTP request open while audio is produced.
- **Pay before generating.** Audio generation starts only after a cryptographically verified payment webhook. Never trust the frontend's "paid" claim.
- **Idempotency everywhere.** Duplicate webhooks or worker restarts must not create duplicate paid generations.
- **No blind retries.** Check provider job status before retrying a timeout. Exponential backoff for transient errors, dead-letter and admin visibility for permanent ones, scheduled reconciliation for stale `PROCESSING` jobs.
- **Limit concurrency** to respect provider rate limits and budget.
- **Privacy.** Songs are private by default; sharing is explicit opt-in. Do not log personal stories. Plan retention and deletion.
- **Config over constants.** Claude model id, ElevenLabs model id, and API keys come from environment variables and stay server-side.

## Product scope

**Phase 1 (MVP):** song creation form, lyric preview/edit/approve, paid audio generation, result page (player, download, lyrics, share, regenerate), user dashboard, admin dashboard (orders, revenue, success rate, failed jobs, provider costs, cost per song).

**Later:** cover art, video clips, instrumental versions, credit packs, subscriptions.

## Business model

Start with **pay-per-song** (one standard package, optional premium). Illustrative test prices: ₹199 short, ₹399 standard, ₹699 premium, ₹99–₹199 per extra version. Credits/subscriptions can come later for repeat buyers (gifting businesses, wedding planners).

Track from day one: music API cost per song, attempts per completed song, generation success rate, refund rate, revenue per order, contribution per order. Model retries into the price.

## Legal and licensing

- Confirm the music provider's terms allow commercial API use, generation on behalf of end users, downloading, and redistribution.
- Translate user requests into broad genre attributes; never promise imitation of a specific artist or song.
- Do not promise customers full copyright ownership; get legal advice on the customer license.
- Publish a privacy policy covering what is collected, which AI providers process it, retention, deletion, and sharing.

## Roadmap

To be filled in. Section 14 of the original plan (development roadmap and deployment strategy) was not captured yet.

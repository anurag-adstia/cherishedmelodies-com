# Melody for Two server

Node.js + TypeScript backend for Melody for Two: the REST API the Next.js client talks to, plus the background worker that turns approved lyrics into audio.

> Current focus: generating songs and judging their quality. There is no database: records live in `data/db.json`, audio in `storage/`. Payments are built but switched off (`REQUIRE_PAYMENT=false`). Nothing but Node is required.

Stack: Express 5, Zod, a JSON-file store (no database yet), the Anthropic SDK for lyrics, ElevenLabs Music for audio, local disk for audio files, Razorpay for payments (parked).

## Run it locally

Every external service has a built-in `mock` driver so the full flow (lyrics, generation, download) works offline with no accounts.

```bash
cd server
npm install
cp .env.example .env             # defaults work as-is
npm run dev                      # site + API on http://localhost:4000
```

Data is created on first run: `data/db.json` (users, songs, lyrics, jobs, payments) and `storage/` (audio). Delete both to start fresh.

Check it: `curl localhost:4000/health`.

### Generate a song in three requests

```bash
# 1. Get a token
TOKEN=$(curl -s -X POST localhost:4000/api/auth/register -H 'content-type: application/json' \
  -d '{"email":"you@example.com","name":"You","password":"supersecret1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).token')

# 2. Story in, queued song out (lyrics are written and approved for you)
curl -s -X POST localhost:4000/api/generate -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{
  "relationship":"wife","recipientName":"Priya","genre":"pop","vocals":"male",
  "story":"We met at college, in the library. Our first trip was to Manali and it snowed the morning we left. You make every day special.",
  "contactEmail":"you@example.com","contactPhone":"+91 98765 43210",
  "lyricsNote":"mention the snow"
}'
# Optional fields with defaults: occasion (just_because), mood (romantic), language (english), duration (standard).
# No song is ever longer than two minutes: duration is "short" (~60 s) or "standard" (≤120 s).
# -> 202 { id, status: "QUEUED", lyrics: [...], jobs: [...] }

# 3. Poll until status is COMPLETED; assets[0].url is a playable link
curl -s localhost:4000/api/songs/<id> -H "Authorization: Bearer $TOKEN"
```

To review or edit lyrics before the audio is made, use the step-by-step route instead: `POST /api/songs`, `POST /api/songs/:id/lyrics` (repeat with a `note` for rewrites), `PATCH /api/songs/:id/lyrics/:version` to edit, then `POST /api/songs/:id/generate`.

### Testing with the real models

Set `LYRICS_PROVIDER=claude` with `ANTHROPIC_API_KEY`, and `MUSIC_PROVIDER=elevenlabs` with `ELEVENLABS_API_KEY`, then restart. Everything else can stay on the mock or local drivers. Audio files land in `storage/songs/<user>/<song>/<job>.mp3`.

### Provider switches

Set these in `.env` as you obtain credentials. The server refuses to start in production with mock payments or mock music.

| Feature | Variable | Values |
|---|---|---|
| Lyrics | `LYRICS_PROVIDER` | `mock`, `claude` (needs `ANTHROPIC_API_KEY`; model from `CLAUDE_MODEL`) |
| Music | `MUSIC_PROVIDER` | `mock` (generates a playable WAV), `elevenlabs` (needs `ELEVENLABS_API_KEY`) |
| Storage | `LOCAL_STORAGE_DIR` | Audio files on disk, served through signed expiring links by this API |
| Records | `DATA_FILE` | Path of the JSON store, default `./data/db.json` |
| Payments | `PAYMENT_PROVIDER` | `mock`, `razorpay` (needs key id, key secret, webhook secret) |
| Email | `EMAIL_DRIVER` | `log`, `resend` |
| Queue | `GENERATION_CONCURRENCY` | Jobs run inside the API process; this caps simultaneous provider calls |
| Payment gate | `REQUIRE_PAYMENT` | `false` (default): generate right after lyrics; `true`: checkout and a verified payment are required |

Users whose email is listed in `ADMIN_EMAILS` get the `ADMIN` role when they register.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Site + API with reload (server files only; Next hot-reloads the client itself). `SERVE_CLIENT=false` for API only |
| `npm run build` / `npm start` | Compiled entrypoint |
| `npm run typecheck` | `tsc --noEmit` |

## API

All `/api/songs` and `/api/users` routes need `Authorization: Bearer <token>`. Errors are `{ "error": { "code", "message", "details?" } }`.

### Auth

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/auth/register` | `{ email, name, password }` | `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` | `{ user, token }` |
| GET | `/api/auth/me` | | `{ user }` |

### Songs

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/songs` | song form (see `SongFormSchema`) | Creates a `DRAFT` |
| GET | `/api/songs/:id` | | Full song with lyrics, jobs, assets (signed URLs), payments |
| PATCH | `/api/songs/:id` | song form | Blocked while generating; duration locked after payment |
| DELETE | `/api/songs/:id` | | Blocked while generating; removes stored audio |
| GET | `/api/users/me/songs` | | `{ songs: [...] }` newest first |

### Lyrics

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/songs/:id/lyrics` | `{ note? }` | New version; clears approval. Capped by `MAX_LYRIC_VERSIONS` unless Premium is paid |
| GET | `/api/songs/:id/lyrics` | | `{ lyrics: [...] }` |
| PATCH | `/api/songs/:id/lyrics/:version` | `LyricsContent` | Edit in place; title follows the content |
| POST | `/api/songs/:id/lyrics/approve` | `{ version }` | Song moves to `AWAITING_PAYMENT` (or stays paid) |

### Generation

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/generate` | song form + `lyricsNote?` | One shot: draft, lyrics, approval and queued audio. 202 with the song |
| POST | `/api/songs/:id/generate` | | Queue audio for a song. Approves the latest lyric version if none is approved. Up to 3 versions per song while `REQUIRE_PAYMENT=false` |
| POST | `/api/songs/:id/regenerate` | | Extra audio version (plan entitlements apply when payment is required) |
| POST | `/api/songs/:id/retry` | | Free retry after a `FAILED` job |
| GET | `/api/songs/:id/download` | | `{ url, mimeType, expiresAt }` short-lived link |
| POST | `/api/songs/:id/share` | `{ enabled }` | `{ shareToken }`; only completed songs |
| GET | `/api/share/:token` | public | Title, lyrics, audio. Never the personal story |
| GET | `/api/files/*` | signed | Local storage driver only |

### Payments (built, disabled until `REQUIRE_PAYMENT=true`)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/songs/:id/checkout` | `{ planId }` | Returns `{ paymentId, orderId, amountMinor, currency, planId, provider, publicKey }` for the Razorpay widget. Plan must cover the song length |
| POST | `/api/songs/:id/payments/verify` | `{ orderId, providerPaymentId, signature }` or `{ orderId, mock: true }` | Verifies the checkout signature, marks `PAID`, queues generation. Idempotent |
| POST | `/api/webhooks/payments` | provider payload (raw) | Signature verified, de-duplicated by event id, marks paid/failed/refunded, queues generation |
| POST | `/api/webhooks/music` | | Acknowledges only; ElevenLabs returns audio inline |

### Admin (role `ADMIN`)

`GET /api/admin/stats`, `GET /api/admin/orders`, `GET /api/admin/failed-jobs`, `GET /api/admin/daily?days=14`, `GET /api/admin/songs/:id`, `POST /api/admin/songs/:id/retry`, `POST /api/admin/payments/:id/refund`, `POST /api/admin/jobs/reconcile`.

## How generation works

1. `POST /api/generate`, `POST /api/songs/:id/generate`, or (when payments are on) a verified payment calls `startGeneration`.
2. `startGeneration` checks approved lyrics, no in-flight job, and the version cap or plan entitlements, then inserts a `GenerationJob` and enqueues it.
3. The processor marks the job `PROCESSING`, walks the stages `preparing → composing → vocals → finalizing → done`, calls the music provider, uploads to storage, writes a `SongAsset`, and marks the song `COMPLETED`. The client polls `GET /api/songs/:id`.
4. Failures are `GenerationError`s tagged transient or permanent. Transient ones retry with exponential backoff up to `GENERATION_MAX_ATTEMPTS`; permanent ones mark the job and song `FAILED` and email the user. On restart, jobs that were mid-call are failed (retry is free) and queued ones are re-queued; a reconciler fails anything stuck for 20 minutes.

## Persistence

`src/lib/store.ts` is a small JSON-file database: every collection is an array in memory, mutations are written back atomically (temp file + rename) once per event-loop tick, and the response is sent after the write lands. Node is single-threaded and generation runs in the same process, so a check-then-write inside one synchronous block cannot race.

`docs/schema.prisma` mirrors the collections for when we move to PostgreSQL. Swapping the store for a real database means replacing the functions in `src/lib/store.ts`; the modules only call `db.<collection>.find/insert/update`.

Testing failure paths with the mock music provider: put `[fail]` in the story for a permanent failure or `[flaky]` for a transient one.

## Layout

```text
src/
├── main.ts               # API entrypoint
├── app.ts                # Express app, middleware, error handler
├── config/env.ts         # Zod-validated environment
├── lib/                  # store (JSON file), models, logger, errors, validation
├── shared/               # option enums, lyric schema, plans (mirror client/src/lib)
├── modules/
│   ├── auth/             # JWT register/login, requireAuth/requireAdmin
│   ├── songs/            # CRUD, sharing, download, serializer
│   ├── lyrics/           # versions, edit, approve
│   ├── payments/         # checkout, verify, webhooks
│   ├── generation/       # in-process queue, processor, entitlements
│   ├── share/            # public share endpoint
│   ├── files/            # signed local file serving
│   └── admin/            # ops endpoints
└── providers/
    ├── lyrics/           # mock, claude
    ├── music/            # mock, elevenlabs
    ├── storage/          # local disk (S3 later, same interface)
    ├── payments/         # mock, razorpay
    └── email/            # log, resend
```

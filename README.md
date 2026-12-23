# Cherished Melodies (cherishedmelodies.com)

Three copies of the songtoremember.co funnel (landing page → 7-step song form → song preview), wired to a song API that writes the lyrics and produces the song. Built from the `template/cherishedmelodies-com` site plus the `music-generation` server.

## Funnels

| Funnel | Landing page | Song form | Preview / email link |
| --- | --- | --- | --- |
| A (also `/`) | `/landers/0560zbddh` | `/quiz/0560zbddh` | `/quiz/0560zbddh/preview` |
| B | `/landers/8546ejxtv` | `/quiz/8546ejxtv` | `/quiz/8546ejxtv/preview` |
| C | `/landers/5048xkhyy` | `/quiz/5048xkhyy` | `/quiz/5048xkhyy/preview` |

Codes live in `client/app/lib/funnels.ts`. Every link on a funnel's pages stays inside that funnel. The old paths `/products/personalized-song` and `/pages/preview` redirect to funnel A.

## How a song is made

1. The form (`client/public/js/song-form.js`) collects the answers. On step 7 it opens a guest session (`POST /api/auth/guest`), creates the song (`POST /api/songs`, with the funnel's preview path) and writes lyrics (`POST /api/songs/:id/lyrics`).
2. Review step: "Fix this" writes a new version with the note (4 versions in all, `MAX_LYRIC_VERSIONS`).
3. "Looks good" starts production (`POST /api/songs/:id/generate`) and opens `/quiz/<code>/preview?song=<id>`, which shows progress, then the player, Download and a share link.
4. When the song is ready, the server emails the customer a link to `/quiz/<code>/preview?share=<token>`.

## Layout

```text
client/   Next.js 16 site: content/ (page markup), public/ (videos, audio, fonts, section scripts), app/ (routes, tracking)
server/   Express 5 API: guest sessions, songs, lyrics, generation queue, email, share links (see server/README.md)
```

One process serves both: Express handles `/api`, and Next.js handles everything else, on one port.

## Run locally (free: mock lyrics, mock music, emails written to the log)

```bash
npm run install:all
cp server/.env.example server/.env      # set JWT_SECRET; providers default to mock
# client/.env holds the NEXT_PUBLIC_* tracking values (GTM, Jitsu, IP key, site name)
npm run dev                             # http://localhost:4000 (PORT=4100 npm run dev if 4000 is taken)
```

## Real lyrics and music (paid)

Set these in `server/.env` only when you want real songs. Each song then costs API credits:

```bash
LYRICS_PROVIDER=claude      ANTHROPIC_API_KEY=...
MUSIC_PROVIDER=elevenlabs   ELEVENLABS_API_KEY=...
EMAIL_DRIVER=resend         RESEND_API_KEY=...
API_PUBLIC_URL=https://cherishedmelodies.com   # used in the email link
```

## Deploy (Docker / Coolify, not Netlify: the API needs a long-running server and a disk)

```bash
docker compose up -d --build
```

Pass the `NEXT_PUBLIC_*` values as build args (they are baked in at build time) and the server values as environment variables (see `docker-compose.yml`). Song records and audio live on the `/data` volume. Providers default to mock, so nothing is billed until you set the paid providers above.

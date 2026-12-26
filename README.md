# Cherished Melodies (cherishedmelodies.com)

Three copies of the songtoremember.co funnel (landing page → 7-step song form → song preview), wired to a song API that writes the lyrics and produces the song. Built from the `template/cherishedmelodies-com` site plus the `music-generation` server.

## Funnels

Three identical copies of the songtoremember.co funnel. Each has its own code:

| Funnel | Landing page | Song form | Song preview + offer | Bought song |
| --- | --- | --- | --- | --- |
| A | `/` | `/cherished-musical-memories/0560zbddh` | `/cherished-musical-memories/0560zbddh/preview` | `/cherished-musical-memories/0560zbddh/song` |
| B | `/landers/8546ejxtv` | `/cherished-musical-memories/8546ejxtv` | `/cherished-musical-memories/8546ejxtv/preview` | `/cherished-musical-memories/8546ejxtv/song` |
| C | `/landers/5048xkhyy` | `/cherished-musical-memories/5048xkhyy` | `/cherished-musical-memories/5048xkhyy/preview` | `/cherished-musical-memories/5048xkhyy/song` |

Codes live in `client/app/lib/funnels.ts`. Funnel A's landing page is the site root; `/landers/0560zbddh` redirects to `/`. Every link on a funnel's pages stays inside that funnel. The old paths `/products/personalized-song` and `/pages/preview` redirect to funnel A.

## How a song is made and sold

1. **Popup** ("Before you go", 10% off): `POST /api/subscribe` saves the email and emails the code. Checkout applies 10% when the song's email matches (their site uses Klaviyo for this).
2. **Form** (`client/public/js/song-form.js`): guest session, then song, then lyrics (`/api/auth/guest`, `/api/songs`, `/api/songs/:id/lyrics`). The review step has "Fix this", and "Looks good" starts the song (`/api/songs/:id/generate`) and opens `/cherished-musical-memories/<code>/preview?songOrderId=<id>`.
3. **Preview page**: their section markup and script, copied as-is (`client/content/preview.html`, `client/public/js/preview.js`). It calls:
   - `GET /api/preview/status`: progress, then a preview clip (first `PREVIEW_SECONDS`, default 90).
   - `POST /api/preview/fix` and `/api/preview/undo-fix`: one free change, with switching between versions.
   - `POST /api/checkout/create`: delivery speed ($98 Christmas 30-minute / $69 1-day / $39 72-hour), lyrics PDF +$9, second version +$19. Prices are computed on the server and must match the page.
4. **Payment**: `CHECKOUT_PROVIDER=mock` is a free test checkout that marks the order paid. `stripe` uses Stripe Checkout; the buyer returns to `/api/checkout/return`, and the webhook is `/api/webhooks/stripe`.
5. **Delivered at once after payment**: the delivery email links to `/cherished-musical-memories/<code>/song`, which has the full song, download, lyrics, the printable lyrics PDF, and the second version (made after payment).

Before payment, the full audio is never served (song API, download and share are locked). Only the preview clip plays.

## Layout

```text
client/   Next.js 16 site: content/ (page markup), public/ (videos, audio, fonts, section scripts), app/ (routes, tracking)
server/   Express 5 API: guest sessions, songs, lyrics, generation queue, email, share links (see server/README.md)
```

One process serves both: Express handles `/api`, and Next.js handles everything else, on one port.

## Tracking

Same stack as the other Adstia sites:

| Tracker | How it is loaded | Set with |
|---|---|---|
| GTM | root layout | `NEXT_PUBLIC_GTM_CONTAINER_ID` |
| Microsoft Clarity | through the GTM container (add the Clarity tag there); the site sends identify, session tags and events | GTM |
| Jitsu | `jitsu-script.js` (adstia-scripts), sends `page_view` itself | `NEXT_PUBLIC_JITSU_URL` |
| Voluum | `voluum-scripts.js` | `NEXT_PUBLIC_VOLUUM_URL` |
| adstia-scripts, UA parser | FunnelLayout | `NEXT_PUBLIC_IP_ADDRESS_API_KEY` |
| Adstia lead store | POST to server.adstiacms.com on every lead | always on |
| Pabbly | through server.adstiacms.com on every lead | `NEXT_PUBLIC_PABBLY_WEBHOOK_URL` (empty = off) |

Funnel events go through `window.cmTrack` (`client/public/js/cm-tracking.js`), which sends each one to every configured provider with the same names and payloads as `adstia-sites/_shared/tracking`:

| When | Jitsu | GTM dataLayer | Clarity | Lead store / Pabbly |
|---|---|---|---|---|
| A lander link into the song form is clicked | `cta_click` | `ctaButtonClick` | `cta_click` | |
| A song-form step is shown | | | `quiz_step<N>_view` | |
| A song-form step is answered | `quiz_data` | `quiz` | | |
| Name and email given (end of the questions) | `lead_submit` | `Lead` | `quiz_submit` | both |

Every Jitsu event also carries `company` (`NEXT_PUBLIC_COMPANY`), `page_type`, `traffic` (`qa` on localhost, netlify.app or `?qa=1`), `test_id` and `test_variant`. Short answers (relationship, name, occasion, voice, genre, email) are stored in `localStorage.quizValues`; the free-text story answers are tracked as answered, never with their text.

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
CHECKOUT_PROVIDER=stripe    STRIPE_SECRET_KEY=...   STRIPE_WEBHOOK_SECRET=...   # webhook: https://<domain>/api/webhooks/stripe
API_PUBLIC_URL=https://cherishedmelodies.com   # used in the email link
```

## Deploy (Docker / Coolify, not Netlify: the API needs a long-running server and a disk)

```bash
docker compose up -d --build
```

Pass the `NEXT_PUBLIC_*` values as build args (they are baked in at build time) and the server values as environment variables (see `docker-compose.yml`). Song records and audio live on the `/data` volume. Providers default to mock, so nothing is billed until you set the paid providers above.

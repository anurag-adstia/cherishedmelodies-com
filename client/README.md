# Melody for Two — client (melodyfortwo.com)

Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind CSS v4 frontend for Melody for Two. **It runs entirely on mock data**: there is no backend yet, and every "API call" is a local function that resolves after a short delay.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other scripts: `npm run build`, `npm run start`, `npm run lint`.

## Pages

| Route | What it does |
|---|---|
| `/` | Landing page: hero with a playable sample, how it works, occasions, sample songs, pricing, FAQ |
| `/create` | Four-step funnel: who it's for + first name → genre + voice → story (with prompt chips) → email + phone. Then a lyrics preview/edit/rewrite/approve screen before checkout. Accepts `?song=<id>` to resume a draft; `?occasion=` from landing links is stored silently |
| `/checkout/[id]` | Plan selection, order summary, simulated Razorpay payment. On "payment", a mock generation job is queued |
| `/songs/[id]` | Song page. Shows live generation progress, a failure state with free retry, or the finished song with player, download, share toggle, copy link, new audio version, lyrics, details, and activity |
| `/dashboard` | The user's songs with status filters and summary tiles. Includes a "Reset demo data" button |
| `/share/[token]` | Public view of a shared song (player + lyrics only, no personal story) |
| `/admin` | Internal ops view: KPI tiles, recent orders, unit economics, 14-day table, failed-jobs queue |
| `/login` | Mock sign-in that routes to the dashboard |

## Talking to the server

The pages call `src/lib/api/` which, by default, talks to the Express server in `../server`. Normally the server also serves this app (run `npm run dev` from the repo root; site and API on port 4000), so API calls go to `/api/...` on the same origin.

| Variable (`.env.local`) | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | empty (same origin) | Base URL of the API; set only when the API runs separately |
| `NEXT_PUBLIC_USE_MOCK_API` | `false` | `true` runs the UI on browser-only mock data, no server needed |
| `NEXT_PUBLIC_REQUIRE_PAYMENT` | `false` | `false` skips the checkout page: approving lyrics starts generation directly. Set `true` (and `REQUIRE_PAYMENT=true` on the server) to bring the payment step back |

```text
src/lib/api/
├── http.ts    # fetch wrapper, bearer token in localStorage, ApiError from the server's { error } envelope
├── auth.ts    # ensureSession(): signs in the demo account (registers it on first use) until real sign-in exists
├── songs.ts   # one function per endpoint; every response is written into the client store
└── index.ts   # picks the server or mock implementation
```

Flow: `POST /api/songs` → `POST /api/songs/:id/lyrics` (repeat with `note` for rewrites) → `PATCH …/lyrics/:version` for edits → `POST …/lyrics/approve` → `POST /api/songs/:id/generate` → poll `GET /api/songs/:id` every 2.5 s until `COMPLETED`. The dashboard loads `GET /api/users/me/songs`; the share page reads the public `GET /api/share/:token`.

The lyrics provider is chosen on the server (`LYRICS_PROVIDER=mock|claude` in `server/.env`). The two-minute cap is enforced on both sides: the server trims model output to the line budget and rejects over-length edits, and the client blocks approval when the estimate exceeds the cap.

## Mock mode

With `NEXT_PUBLIC_USE_MOCK_API=true` the fake backend in `src/lib/mock/api.ts` is used instead:

- **Store**: songs live in memory and are mirrored to `localStorage`. The server render always uses seed data; the client swaps in the persisted copy after hydration. Components gate on `useIsHydrated()` to avoid mismatches.
- **Generation simulation**: a job walks through `preparing → composing → vocals → finalizing → done` on a timer. In-flight jobs resume after a reload.
- **Audio**: completed songs point at public sample MP3s from SoundHelix so the player works offline.
- **Lyrics**: `generateMockLyrics` splits the free-text story into "how we met", "a memory", and "a message" and fills language templates to the same line budget.

## Motion and visuals

Decorative, animated pieces live in `src/components/fx/`:

| Component | What it does |
|---|---|
| `Reveal` | Fades/slides content in on scroll (IntersectionObserver). `stagger` animates children in sequence |
| `Blobs` | Slowly morphing gradient blobs plus a dotted grid for section backgrounds |
| `Waveform` | Animated SVG audio bars with a brand gradient |
| `Vinyl` | Spinning SVG record |
| `FloatingNotes` | Drifting SVG music notes and sparkles |
| `FlowPath` | Dashed SVG path with a travelling dot, used behind "How it works" |
| `Marquee` | Infinite horizontal scroller |
| `CountUp` | Animates numbers up when they enter the viewport |

Keyframes and helper classes (`card-hover`, `btn-shine`, `gradient-text`, `gradient-border`, `reveal`, `stagger`) are in `globals.css`. Everything respects `prefers-reduced-motion`.

## Structure

```text
src/
├── app/                      # Routes (App Router)
│   ├── create/               # Wizard (page + client component + skeleton)
│   ├── checkout/[id]/
│   ├── songs/[id]/
│   ├── share/[token]/
│   ├── dashboard/
│   ├── admin/
│   └── login/
├── components/
│   ├── ui/                   # Button, Card, Badge, Field, Pill, OptionCard, StatTile, EmptyState, Equalizer
│   ├── fx/                   # Reveal, Blobs, Waveform, Vinyl, FloatingNotes, FlowPath, Marquee, CountUp
│   ├── layout/               # Navbar, Footer, PageHeader
│   ├── songs/                # AudioPlayer, LyricsView, LyricsEditor, SongCard, StatusBadge, GenerationProgress
│   └── create/               # FunnelProgress, BasicsStep, GenreStep, StoryStep, ContactStep, LyricsStep
└── lib/
    ├── api/                  # Server client (see above)
    ├── mock/                 # Browser-only fake backend
    ├── lyricsBudget.ts       # Two-minute cap: line budgets and duration estimate (mirrored in server/src/shared)
    └── …                     # Types, options, brand, formatting, store
```

Theming uses CSS variables defined in `src/app/globals.css` and exposed to Tailwind through `@theme inline`. The site is light-only; there is no dark mode.

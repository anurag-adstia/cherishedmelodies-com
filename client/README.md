# Cherished Melodies site (client)

Next.js 16 site for the three funnels. It runs inside the API server (see the root README); `npm run dev` here alone shows the pages, but the song form needs the API.

- `content/home.html`, `content/product.html`: page markup (songtoremember.co sections, rebranded), rewritten per funnel by `app/lib/html.ts`.
- `public/js/home.js`: landing-page section scripts and the popup. `public/js/song-form.js`: the 7-step form and its API calls.
- `public/videos`, `public/audio`: Mixkit stock media (see the CREDITS.md files).
- Tracking: GTM, Clarity (via GTM), Jitsu, Voluum (landing `/`, `/landers/*`; offer `/cherished-musical-memories/*`), all from `NEXT_PUBLIC_*` env values.

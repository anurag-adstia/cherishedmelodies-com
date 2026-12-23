/**
 * The three copies of the songtoremember.co funnel. Each has its own coded
 * slug (same style as the other Adstia sites), so traffic can be split and
 * tracked per funnel:
 *   /landers/<code>        landing page
 *   /cherished-musical-memories/<code>           7-step song form (lyrics written by the song API)
 *   /cherished-musical-memories/<code>/preview   song preview, free change, offer + checkout
 *   /cherished-musical-memories/<code>/song      the bought song (delivery email link)
 * `/` shows funnel A's landing page.
 */
export const FUNNELS = [
  { key: "A", code: "0560zbddh" },
  { key: "B", code: "8546ejxtv" },
  { key: "C", code: "5048xkhyy" },
] as const;

export type Funnel = (typeof FUNNELS)[number];

export const DEFAULT_FUNNEL: Funnel = FUNNELS[0];

export function funnelByCode(code: string): Funnel | undefined {
  return FUNNELS.find((f) => f.code === code);
}

export const funnelParams = () => FUNNELS.map((f) => ({ code: f.code }));

export const landerPath = (f: Funnel) => `/landers/${f.code}`;
/** URL slug of the song form (was /quiz). Also in public/js/song-form.js, server songs.routes.ts and next.config.ts. */
export const QUIZ_SLUG = "cherished-musical-memories";

export const quizPath = (f: Funnel) => `/${QUIZ_SLUG}/${f.code}`;
export const previewPath = (f: Funnel) => `/${QUIZ_SLUG}/${f.code}/preview`;

/**
 * The three copies of the songtoremember.co funnel. Each has its own coded
 * slug (same style as the other Adstia sites), so traffic can be split and
 * tracked per funnel:
 *   /landers/<code>        landing page
 *   /quiz/<code>           7-step song form (lyrics written by the song API)
 *   /quiz/<code>/preview   song progress + player (also the email link)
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
export const quizPath = (f: Funnel) => `/quiz/${f.code}`;
export const previewPath = (f: Funnel) => `/quiz/${f.code}/preview`;

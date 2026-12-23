import fs from "node:fs";
import path from "node:path";
import { landerPath, quizPath, type Funnel } from "./funnels";

/**
 * Page markup lives in /content as plain HTML (the reference site's own
 * section markup, rebranded). It is read at build time and rendered as-is.
 */
export function readContent(file: string): string {
  return fs.readFileSync(path.join(contentDir(), file), "utf8");
}

/** `next build` runs in client/; the API server (one process) runs Next from server/. */
function contentDir(): string {
  const own = path.join(process.cwd(), "content");
  return fs.existsSync(own) ? own : path.join(process.cwd(), "..", "client", "content");
}

/**
 * The same markup for one funnel: every "create your song" link goes to this
 * funnel's quiz and the logo goes back to this funnel's landing page, so a
 * visitor never crosses into another funnel.
 */
export function funnelContent(file: string, funnel: Funnel): string {
  return readContent(file)
    .replaceAll('href="/products/personalized-song', `href="${quizPath(funnel)}`)
    .replaceAll('href="/"', `href="${landerPath(funnel)}"`)
    .replaceAll('data-variant-id="cherished-melodies-song"', `data-variant-id="cherished-melodies-song" data-lander="${landerPath(funnel)}"`);
}

/** Header and footer of the site, taken from the product page markup. */
export function siteChrome(funnel: Funnel): { header: string; footer: string } {
  const html = funnelContent("product.html", funnel);
  const mainStart = html.indexOf("<main");
  const mainEnd = html.indexOf("</main>") + "</main>".length;
  return { header: html.slice(0, mainStart), footer: html.slice(mainEnd) };
}

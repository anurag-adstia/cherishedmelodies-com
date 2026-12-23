import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WEBSITE_CONFIG } from "../../../lib/constants";
import { funnelByCode, funnelParams, landerPath, quizPath } from "../../../lib/funnels";
import { siteChrome } from "../../../lib/html";
import SongPreview from "./SongPreview";

export const dynamicParams = false;
export const generateStaticParams = funnelParams;

export const metadata: Metadata = {
  title: `Your song – ${WEBSITE_CONFIG.NAME}`,
  robots: { index: false },
};

// End of the song form (?song=<id>, the buyer) and the link in the
// "your song is ready" email or a shared link (?share=<token>).
export default async function Preview({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel) notFound();
  const { header, footer } = siteChrome(funnel);
  return (
    <div className="cm-page">
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: header }} />
      <main id="MainContent" role="main">
        <SongPreview landerHref={landerPath(funnel)} quizHref={quizPath(funnel)} />
      </main>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: footer }} />
    </div>
  );
}

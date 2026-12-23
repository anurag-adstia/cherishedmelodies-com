import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WEBSITE_CONFIG } from "../../../lib/constants";
import { funnelByCode, funnelParams, landerPath, quizPath } from "../../../lib/funnels";
import { siteChrome } from "../../../lib/html";
import SongPage from "./SongPage";

export const dynamicParams = false;
export const generateStaticParams = funnelParams;

export const metadata: Metadata = {
  title: `Your song – ${WEBSITE_CONFIG.NAME}`,
  robots: { index: false },
};

// After checkout (?songOrderId=<id>), and the link in the delivery email.
export default async function Song({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel) notFound();
  const { header, footer } = siteChrome(funnel);
  return (
    <div className="cm-page">
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: header }} />
      <main id="MainContent" role="main">
        <SongPage landerHref={landerPath(funnel)} quizHref={quizPath(funnel)} />
      </main>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: footer }} />
    </div>
  );
}

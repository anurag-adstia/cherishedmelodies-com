import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { WEBSITE_CONFIG } from "../../../lib/constants";
import { funnelByCode, funnelParams } from "../../../lib/funnels";
import { funnelContent, siteChrome } from "../../../lib/html";

export const dynamicParams = false;
export const generateStaticParams = funnelParams;

export const metadata: Metadata = {
  title: `Your song – ${WEBSITE_CONFIG.NAME}`,
  robots: { index: false },
};

// songtoremember.co's song preview page (?songOrderId=<id>): waiting video and
// progress, the free preview, one free change, delivery options and checkout.
export default async function Preview({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel) notFound();
  const { header, footer } = siteChrome(funnel);
  return (
    <>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: header }} />
      <main id="MainContent" role="main">
        <div className="cm-page" dangerouslySetInnerHTML={{ __html: funnelContent("preview.html", funnel) }} />
      </main>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: footer }} />
      <Script src="/js/preview.js" strategy="afterInteractive" />
    </>
  );
}

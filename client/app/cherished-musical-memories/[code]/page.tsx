import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { WEBSITE_CONFIG } from "../../lib/constants";
import { funnelByCode, funnelParams } from "../../lib/funnels";
import { funnelContent } from "../../lib/html";

export const dynamicParams = false;
export const generateStaticParams = funnelParams;

export const metadata: Metadata = {
  title: `Personalized Song – ${WEBSITE_CONFIG.NAME}`,
};

// The form script reads the funnel code from the URL (/cherished-musical-memories/<code>).
export default async function Quiz({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel) notFound();
  return (
    <>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: funnelContent("product.html", funnel) }} />
      <Script src="/js/song-form.js" strategy="afterInteractive" />
    </>
  );
}

import Script from "next/script";
import { funnelContent } from "../lib/html";
import type { Funnel } from "../lib/funnels";

export default function LanderPage({ funnel }: { funnel: Funnel }) {
  return (
    <>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: funnelContent("home.html", funnel) }} />
      <Script src="/js/home.js" strategy="afterInteractive" />
    </>
  );
}

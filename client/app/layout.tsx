import type { Metadata } from "next";
import Script from "next/script";
import "./theme.css";
import "./base.css";
import "./cm.css";
import FunnelLayout from "./components/FunnelLayout";
import { WEBSITE_CONFIG } from "./lib/constants";

export const metadata: Metadata = {
  title: WEBSITE_CONFIG.DEFAULT_META_TITLE,
  description: WEBSITE_CONFIG.DEFAULT_META_DESCRIPTION,
  metadataBase: new URL(`https://${WEBSITE_CONFIG.DOMAIN_HOST}`),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_CONTAINER_ID;

  return (
    <html lang="en" className="js">
      <body className="gradient link-btns--arrow action-btns--center">
        {/* cmTrack(): funnel events to Jitsu, GTM, Clarity, the Adstia lead store and Pabbly (see the file). */}
        <Script src="/js/cm-tracking.js" strategy="beforeInteractive" />
        {gtmId && (
          <>
            <Script id="gtm-script" strategy="afterInteractive">
              {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
            </Script>
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
                height="0"
                width="0"
                style={{ display: "none", visibility: "hidden" }}
              />
            </noscript>
          </>
        )}
        <FunnelLayout>{children}</FunnelLayout>
      </body>
    </html>
  );
}

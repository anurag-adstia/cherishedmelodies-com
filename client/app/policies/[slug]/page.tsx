import type { Metadata } from "next";
import { WEBSITE_CONFIG } from "../../lib/constants";
import { notFound } from "next/navigation";
import { siteChrome } from "../../lib/html";
import { DEFAULT_FUNNEL } from "../../lib/funnels";

// REPLACE: each policy's real text. The footer links to these four pages.
const POLICIES: Record<string, { title: string; body: string[] }> = {
  "shipping-policy": {
    title: "Shipping policy",
    body: ["Your song is delivered digitally by email. Add your full shipping policy text here."],
  },
  "refund-policy": {
    title: "Refund Policy",
    body: ["Add your refund policy text here."],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    body: ["Add your privacy policy text here."],
  },
  "terms-of-service": {
    title: "Terms of Service",
    body: ["Add your terms of service text here."],
  },
};

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${POLICIES[slug]?.title ?? "Policy"} – ${WEBSITE_CONFIG.NAME}` };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();
  const { header, footer } = siteChrome(DEFAULT_FUNNEL);
  return (
    <div className="cm-page">
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: header }} />
      <main id="MainContent" role="main">
        <div className="cm-text-page">
          <h1>{policy.title}</h1>
          {policy.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </main>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: footer }} />
    </div>
  );
}

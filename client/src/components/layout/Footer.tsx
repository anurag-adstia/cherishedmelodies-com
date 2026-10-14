import Link from "next/link";
import { ArrowRight, Heart, Lock, Mail, ShieldCheck } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { Logo } from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";
import { OCCASIONS } from "@/lib/options";

const YEAR = new Date().getFullYear();

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Create a song", href: "/create" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Sample songs", href: "/#samples" },
      { label: "Pricing", href: "/#pricing" },
      { label: "My songs", href: "/dashboard" },
    ],
  },
  {
    title: "Occasions",
    links: OCCASIONS.slice(0, 6).map((o) => ({ label: o.label, href: `/create?occasion=${o.value}` })),
  },
  {
    title: "Support",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Contact us", href: `mailto:${BRAND.supportEmail}` },
      { label: "Refund policy", href: "/#faq" },
      { label: "Sign in", href: "/login" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "#" },
      { label: "Terms of use", href: "#" },
      { label: "Licensing", href: "#" },
      { label: "Cookie policy", href: "#" },
    ],
  },
];

type IconProps = SVGProps<SVGSVGElement>;

const Instagram = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
const Youtube = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M2.5 17a24 24 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24 24 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" fill="currentColor" />
  </svg>
);
const Facebook = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const SOCIAL: { label: string; href: string; icon: ComponentType<IconProps> }[] = [
  { label: "Instagram", href: "https://instagram.com", icon: Instagram },
  { label: "YouTube", href: "https://youtube.com", icon: Youtube },
  { label: "Facebook", href: "https://facebook.com", icon: Facebook },
  { label: "Email", href: `mailto:${BRAND.supportEmail}`, icon: Mail },
];

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border bg-muted/40">
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand to-transparent opacity-70" aria-hidden />

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="max-w-sm">
            <Link href="/" aria-label={`${BRAND.name} home`}>
              <Logo size={40} wordmarkClassName="text-xl" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-fg-muted">
              {BRAND.tagline} Share a story, preview the lyrics for free, and hear it sung in minutes.
            </p>

            <div className="mt-6">
              <label htmlFor="footer-email" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Gift ideas, once a month
              </label>
              <div className="mt-2 flex overflow-hidden rounded-xl border border-border-strong bg-elevated focus-within:border-brand focus-within:ring-2 focus-within:ring-(--ring)">
                <input
                  id="footer-email"
                  type="email"
                  placeholder="you@example.com"
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm outline-none placeholder:text-fg-subtle"
                />
                <button
                  type="button"
                  className="flex items-center bg-brand px-3.5 text-white transition-colors hover:bg-brand-strong"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-fg-subtle">No spam. Unsubscribe anytime.</p>
            </div>

            <div className="mt-6 flex items-center gap-2">
              {SOCIAL.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener"
                  aria-label={s.label}
                  className="flex size-9 items-center justify-center rounded-full border border-border bg-elevated text-fg-muted transition-all hover:-translate-y-0.5 hover:border-brand hover:text-brand"
                >
                  <s.icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">{col.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("http") || l.href.startsWith("mailto:") ? (
                      <a href={l.href} className="text-fg-muted transition-colors hover:text-brand">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-fg-muted transition-colors hover:text-brand">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-3 rounded-2xl border border-border bg-elevated p-4 text-sm text-fg-muted sm:grid-cols-3">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-success" /> Lyrics preview before you pay
          </span>
          <span className="inline-flex items-center gap-2">
            <Lock className="size-4 text-success" /> Secure payments via Razorpay &amp; Stripe
          </span>
          <span className="inline-flex items-center gap-2">
            <Heart className="size-4 fill-brand text-brand" /> Songs are private by default
          </span>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 text-xs text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {YEAR} {BRAND.name} ·{" "}
            <a href={BRAND.url} className="hover:text-brand">
              {BRAND.domain}
            </a>
          </p>
          <p className="inline-flex items-center gap-1">
            Made with <Heart className="size-3 fill-brand text-brand" /> in India · Prototype on mock data
          </p>
        </div>
      </div>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Suspense, useState } from "react";
import { cn } from "@/lib/cn";
import { MOCK_USER } from "@/lib/mock/data";
import { Logo } from "@/components/brand/Logo";
import { LinkButton } from "@/components/ui/Button";

const LINKS = [
  { href: "/create", label: "Create a song" },
  { href: "/dashboard", label: "My songs" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/admin", label: "Admin" },
];

function DesktopLinks({ pathname }: { pathname: string | null }) {
  return (
    <>
      {LINKS.map((l) => {
        const active =
          pathname !== null &&
          (pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href) && !l.href.includes("#")));
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-muted text-fg" : "text-fg-muted hover:bg-muted hover:text-fg",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

function ActiveDesktopLinks() {
  const pathname = usePathname();
  return <DesktopLinks pathname={pathname} />;
}

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center" aria-label="Melody for Two home">
          <Logo size={34} className="[&>svg]:transition-transform [&>svg]:duration-300 group-hover:[&>svg]:-rotate-6 group-hover:[&>svg]:scale-105" wordmarkClassName="text-[17px]" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Suspense fallback={<DesktopLinks pathname={null} />}>
            <ActiveDesktopLinks />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <LinkButton href="/create" size="sm" className="hidden sm:inline-flex">
            New song
          </LinkButton>
          <Link
            href="/dashboard"
            className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent"
            title={MOCK_USER.name}
          >
            {MOCK_USER.avatarInitials}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="flex size-9 items-center justify-center rounded-lg text-fg-muted hover:bg-muted md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-border bg-bg px-4 py-3 md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-fg-muted hover:bg-muted hover:text-fg"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

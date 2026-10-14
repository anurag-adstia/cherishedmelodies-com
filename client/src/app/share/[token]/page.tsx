import { Suspense } from "react";
import type { Metadata } from "next";
import { SharedSongClient } from "./SharedSongClient";

export const metadata: Metadata = { title: "A song for you" };

export default function SharePage({ params }: PageProps<"/share/[token]">) {
  return (
    <div className="hero-glow">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
          <Resolved params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Resolved({ params }: { params: PageProps<"/share/[token]">["params"] }) {
  const { token } = await params;
  return <SharedSongClient token={token} />;
}

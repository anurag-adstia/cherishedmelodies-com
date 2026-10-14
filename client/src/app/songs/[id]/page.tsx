import { Suspense } from "react";
import type { Metadata } from "next";
import { SongDetailClient } from "./SongDetailClient";

export const metadata: Metadata = { title: "Your song" };

export default function SongPage({ params }: PageProps<"/songs/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
        <Resolved params={params} />
      </Suspense>
    </div>
  );
}

async function Resolved({ params }: { params: PageProps<"/songs/[id]">["params"] }) {
  const { id } = await params;
  return <SongDetailClient songId={id} />;
}

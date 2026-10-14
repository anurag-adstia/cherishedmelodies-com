import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage({ params }: PageProps<"/checkout/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
        <Resolved params={params} />
      </Suspense>
    </div>
  );
}

async function Resolved({ params }: { params: PageProps<"/checkout/[id]">["params"] }) {
  const { id } = await params;
  return <CheckoutClient songId={id} />;
}

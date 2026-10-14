import { Suspense } from "react";
import type { Metadata } from "next";
import { CreateSongWizard } from "./CreateSongWizard";
import { WizardSkeleton } from "./WizardSkeleton";

export const metadata: Metadata = { title: "Create a song" };

export default function CreatePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<WizardSkeleton />}>
        <CreateSongWizard />
      </Suspense>
    </div>
  );
}

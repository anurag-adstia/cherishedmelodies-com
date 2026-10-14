"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FunnelProgress } from "@/components/create/FunnelProgress";
import { BasicsStep } from "@/components/create/BasicsStep";
import { GenreStep } from "@/components/create/GenreStep";
import { StoryStep, STORY_MAX, STORY_MIN } from "@/components/create/StoryStep";
import { ContactStep } from "@/components/create/ContactStep";
import { LyricsStep, LyricsWriting } from "@/components/create/LyricsStep";
import * as api from "@/lib/api";
import { MOCK_USER } from "@/lib/mock/data";
import { useIsHydrated, useSong, getSong } from "@/lib/store";
import { OCCASIONS } from "@/lib/options";
import type { Genre, Language, LyricsContent, Occasion, Relationship, SongFormInput, VocalPreference } from "@/lib/types";
import { WizardSkeleton } from "./WizardSkeleton";

const TOTAL_STEPS = 4;

/**
 * TEMPORARY: prefilled values so the funnel can be clicked through quickly
 * while testing. Set to `null` to start with an empty form again.
 */
const TEST_DEFAULTS: Partial<SongFormInput> | null = {
  relationship: "girlfriend",
  recipientName: "Anjali",
  genre: "pop",
  vocals: "female",
  language: "english",
  story:
    "I met her for the first time at the college fest. We talked until the lights went off and I knew. She makes every ordinary day feel like a festival.",
  contactEmail: "sachin@example.com",
  contactPhone: "+91 98765 43210",
};

interface Errors {
  relationship?: string;
  recipientName?: string;
  genre?: string;
  story?: string;
  email?: string;
  phone?: string;
}

export function CreateSongWizard() {
  const hydrated = useIsHydrated();
  const params = useSearchParams();
  const songParam = params.get("song");
  const occasionParam = params.get("occasion") as Occasion | null;

  if (!hydrated) return <WizardSkeleton />;
  return <WizardInner key={songParam ?? "new"} resumeSongId={songParam} presetOccasion={occasionParam} />;
}

function WizardInner({ resumeSongId, presetOccasion }: { resumeSongId: string | null; presetOccasion: Occasion | null }) {
  const router = useRouter();
  const existing = resumeSongId ? getSong(resumeSongId) : undefined;
  const occasion = OCCASIONS.some((o) => o.value === presetOccasion) ? presetOccasion! : undefined;

  const [songId, setSongId] = useState<string | null>(existing?.id ?? null);
  const song = useSong(songId ?? "");

  // 1..4 are the funnel questions; 5 is the lyrics review that follows.
  const [step, setStep] = useState(() => (existing?.lyrics.length ? 5 : 1));

  const seed = existing ?? TEST_DEFAULTS ?? undefined;
  const [relationship, setRelationship] = useState<Relationship | null>(seed?.relationship ?? null);
  const [recipientName, setRecipientName] = useState(seed?.recipientName ?? "");
  const [genre, setGenre] = useState<Genre | null>(seed?.genre ?? null);
  const [vocals, setVocals] = useState<VocalPreference>(seed?.vocals ?? "female");
  const [language, setLanguage] = useState<Language>(seed?.language ?? "english");
  const [story, setStory] = useState(seed?.story ?? "");
  const [email, setEmail] = useState(seed?.contactEmail ?? MOCK_USER.email);
  const [phone, setPhone] = useState(seed?.contactPhone ?? "");

  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const clear = (...keys: (keyof Errors)[]) =>
    setErrors((e) => {
      const copy = { ...e };
      keys.forEach((k) => delete copy[k]);
      return copy;
    });

  const validate = (s: number): Errors => {
    const e: Errors = {};
    if (s === 1) {
      if (!relationship) e.relationship = "Pick who this song is for.";
      if (!recipientName.trim()) e.recipientName = "We need their first name for the lyrics.";
    }
    if (s === 2 && !genre) e.genre = "Choose a genre.";
    if (s === 3) {
      if (story.trim().length < STORY_MIN) e.story = `Tell us a little more. At least ${STORY_MIN} characters.`;
      if (story.length > STORY_MAX) e.story = `Please keep it under ${STORY_MAX} characters.`;
    }
    if (s === 4) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address.";
      if (phone.trim() && phone.replace(/[^\d]/g, "").length < 10) e.phone = "Enter a valid mobile number, or leave it blank.";
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => s + 1);
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const formInput = (): SongFormInput => ({
    relationship: relationship!,
    recipientName: recipientName.trim(),
    genre: genre!,
    vocals,
    language,
    story: story.trim(),
    contactEmail: email.trim(),
    contactPhone: phone.trim() || undefined,
  });

  const submit = async () => {
    const e = validate(4);
    setErrors(e);
    if (Object.keys(e).length) return;
    setFailure(null);
    setBusy(true);
    setWriting(true);
    setStep(5);
    try {
      let id = songId;
      if (!id) {
        const created = await api.createDraft(formInput(), occasion);
        id = created.id;
        setSongId(id);
      } else {
        await api.updateDraft(id, formInput());
      }
      const version = await api.generateLyrics(id);
      setSelectedVersion(version.version);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Something went wrong while writing lyrics.");
      setStep(4);
    } finally {
      setWriting(false);
      setBusy(false);
    }
  };

  const rewrite = async (note: string) => {
    if (!songId) return;
    setBusy(true);
    setWriting(true);
    setFailure(null);
    try {
      const version = await api.generateLyrics(songId, note || undefined);
      setSelectedVersion(version.version);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Could not rewrite the lyrics.");
    } finally {
      setWriting(false);
      setBusy(false);
    }
  };

  const save = async (content: LyricsContent) => {
    if (!songId || !currentVersion) return;
    setBusy(true);
    setFailure(null);
    try {
      await api.updateLyrics(songId, currentVersion.version, content);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Could not save the lyrics.");
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    if (!songId || !currentVersion) return;
    setBusy(true);
    setFailure(null);
    try {
      await api.approveLyrics(songId, currentVersion.version);
      if (api.REQUIRE_PAYMENT) {
        router.push(`/checkout/${songId}`);
      } else {
        await api.startGeneration(songId);
        router.push(`/songs/${songId}`);
      }
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Could not start your song.");
    } finally {
      setBusy(false);
    }
  };

  const currentVersion = song?.lyrics.find((v) => v.version === selectedVersion) ?? song?.lyrics[song.lyrics.length - 1];

  const nextLabel: Record<number, string> = {
    1: "Choose Their Sound",
    2: "Tell Your Story",
    3: "Continue",
  };

  return (
    <div className="mx-auto max-w-2xl">
      <FunnelProgress step={Math.min(step, TOTAL_STEPS)} total={TOTAL_STEPS} label={step === 5 ? "Your lyrics" : undefined} />

      {failure ? (
        <div className="mt-6 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">{failure}</div>
      ) : null}

      <div className="mt-10 animate-fade-up" key={step} style={{ animationDuration: "0.4s" }}>
        {step === 1 ? (
          <BasicsStep
            relationship={relationship}
            recipientName={recipientName}
            errors={errors}
            onChange={(patch) => {
              if (patch.relationship !== undefined) {
                setRelationship(patch.relationship);
                clear("relationship");
              }
              if (patch.recipientName !== undefined) {
                setRecipientName(patch.recipientName);
                clear("recipientName");
              }
            }}
          />
        ) : null}

        {step === 2 ? (
          <GenreStep
            recipientName={recipientName}
            genre={genre}
            vocals={vocals}
            language={language}
            error={errors.genre}
            onChange={(patch) => {
              if (patch.genre !== undefined) {
                setGenre(patch.genre);
                clear("genre");
              }
              if (patch.vocals !== undefined) setVocals(patch.vocals);
              if (patch.language !== undefined) setLanguage(patch.language);
            }}
          />
        ) : null}

        {step === 3 ? (
          <StoryStep
            recipientName={recipientName}
            story={story}
            error={errors.story}
            onChange={(s) => {
              setStory(s);
              clear("story");
            }}
          />
        ) : null}

        {step === 4 ? (
          <ContactStep
            recipientName={recipientName}
            email={email}
            phone={phone}
            errors={errors}
            busy={busy}
            onChange={(patch) => {
              if (patch.email !== undefined) {
                setEmail(patch.email);
                clear("email");
              }
              if (patch.phone !== undefined) {
                setPhone(patch.phone);
                clear("phone");
              }
            }}
            onSubmit={submit}
          />
        ) : null}

        {step === 5 ? (
          writing || !song || !currentVersion ? (
            <LyricsWriting />
          ) : (
            <LyricsStep
              song={song}
              version={currentVersion}
              busy={busy}
              onSelectVersion={setSelectedVersion}
              onSave={save}
              onRewrite={rewrite}
              onApprove={approve}
            />
          )
        ) : null}
      </div>

      {step <= 3 ? (
        <div className="mt-12 flex items-center justify-between gap-4">
          {step > 1 ? (
            <Button variant="outline" size="lg" className="rounded-full px-7" onClick={back} icon={<ArrowLeft className="size-4" />}>
              Back
            </Button>
          ) : (
            <span />
          )}
          <Button size="lg" className="btn-shine rounded-full px-8 text-base" onClick={next}>
            {nextLabel[step]}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" size="lg" className="rounded-full px-7" onClick={back} disabled={busy} icon={<ArrowLeft className="size-4" />}>
            Back
          </Button>
        </div>
      ) : null}

      {step === 5 && !writing ? (
        <div className="mt-8">
          <Button variant="ghost" size="sm" onClick={() => setStep(4)} disabled={busy} icon={<ArrowLeft className="size-4" />}>
            Back to details
          </Button>
        </div>
      ) : null}
    </div>
  );
}

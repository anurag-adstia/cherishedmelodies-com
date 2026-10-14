import Link from "next/link";
import { ArrowRight, Check, FileText, Gem, Music2, Play, Sparkles, WandSparkles } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { AudioPlayer } from "@/components/songs/AudioPlayer";
import { LyricsView } from "@/components/songs/LyricsView";
import { Reveal } from "@/components/fx/Reveal";
import { Blobs } from "@/components/fx/Blobs";
import { Waveform } from "@/components/fx/Waveform";
import { Vinyl } from "@/components/fx/Vinyl";
import { FloatingNotes } from "@/components/fx/FloatingNotes";
import { FlowPath } from "@/components/fx/FlowPath";
import { Marquee } from "@/components/fx/Marquee";
import { CountUp } from "@/components/fx/CountUp";
import { SEED_SONGS } from "@/lib/mock/data";
import { formatINR } from "@/lib/format";
import { GENRES, OCCASIONS, PLANS, RELATIONSHIPS, VOCALS, labelFor } from "@/lib/options";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/cn";

const HOW_IT_WORKS = [
  {
    icon: FileText,
    title: "Tell us the story",
    text: "Names, how you met, a memory or two, and the occasion. Takes about three minutes.",
  },
  {
    icon: WandSparkles,
    title: "Preview the lyrics",
    text: "We write original lyrics from your story. Edit any line or ask for a rewrite before you pay.",
  },
  {
    icon: Music2,
    title: "We compose the song",
    text: "Pick a genre and a voice. Full vocals and music are generated in a couple of minutes.",
  },
  {
    icon: Sparkles,
    title: "Share the moment",
    text: "Download the MP3, keep it private, or share a link. The song stays in your account.",
  },
];

const FAQ = [
  {
    q: "Will the song actually use the names and details I provide?",
    a: "Yes. Lyrics are written from your story and you preview and approve them before any audio is generated. You can correct names, dates, or any line.",
  },
  {
    q: "How long is a song?",
    a: "Every song is between one and two minutes, never longer. Lyrics are planned to fit: a one-minute song gets a verse and a chorus, a two-minute song gets two verses, a pre-chorus, a bridge, and two choruses.",
  },
  {
    q: "Which genres and voices can I choose?",
    a: "Pop, Country, Rock, R&B, Jazz, Gospel, Rap, and Hip-Hop, with a female or male voice, or let us surprise you.",
  },
  {
    q: "What if I don't like the result?",
    a: "Every song includes one lyric revision before generation. If the audio has a clear problem, you can retry at no charge. Otherwise, a fresh audio version is available as an add-on.",
  },
  {
    q: "Is my story private?",
    a: "Songs are private by default. A shareable link is created only when you turn sharing on, and you can turn it off anytime.",
  },
  {
    q: "Can I use the song commercially?",
    a: "Songs are licensed for personal use: gifts, celebrations, and sharing with the people in the story. Reach out for commercial licensing.",
  },
];

const STATS = [
  { value: 12400, label: "songs created", suffix: "+" },
  { value: 5, label: "languages" },
  { value: 2, label: "minutes to lyrics", prefix: "~" },
  { value: 98, label: "would gift again", suffix: "%" },
];

export default function HomePage() {
  const hero = SEED_SONGS.find((s) => s.id === "song_priya_anniv")!;
  const heroAudio = hero.assets.find((a) => a.assetType === "audio")!;
  const heroLyrics = hero.lyrics[0].content;
  const samples = SEED_SONGS.filter((s) => s.status === "COMPLETED");
  const marqueeItems = [...RELATIONSHIPS.map((r) => r.label), ...GENRES.map((g) => g.label), ...OCCASIONS.map((o) => o.label)];

  return (
    <div className="overflow-x-clip">
      {/* ---------------- Hero ---------------- */}
      <section className="relative">
        <Blobs variant="hero" />
        <FloatingNotes />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
          <div>
            <span
              className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border bg-elevated/80 px-3 py-1 text-xs font-medium text-fg-muted shadow-sm backdrop-blur"
              style={{ animationDelay: "0.05s" }}
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-success" style={{ animation: "ping-ring 1.8s ease-out infinite" }} />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              Original lyrics, real vocals, your story
            </span>
            <h1
              className="animate-fade-up mt-6 text-4xl leading-[1.05] sm:text-5xl lg:text-[3.9rem]"
              style={{ animationDelay: "0.15s" }}
            >
              A song written about <span className="gradient-text">the two of you.</span>
            </h1>
            <p className="animate-fade-up mt-5 max-w-lg text-lg text-fg-muted" style={{ animationDelay: "0.25s" }}>
              Share how you met, what you remember, and what you want to say. We turn it into a personalized song with
              lyrics, vocals, and music, ready in minutes.
            </p>
            <div className="animate-fade-up mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "0.35s" }}>
              <LinkButton href="/create" size="lg" className="btn-shine" icon={<ArrowRight className="size-4" />}>
                Create your song
              </LinkButton>
              <LinkButton href="#samples" size="lg" variant="outline" icon={<Play className="size-4" fill="currentColor" />}>
                Hear examples
              </LinkButton>
            </div>
            <div className="animate-fade-up mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-muted" style={{ animationDelay: "0.45s" }}>
              <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-success" /> Preview lyrics before you pay</span>
              <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-success" /> Eight genres, your choice of voice</span>
              <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-success" /> Private by default</span>
            </div>
          </div>

          <div className="relative animate-fade-up" style={{ animationDelay: "0.3s" }}>
            <div className="animate-float absolute -right-10 -top-14 hidden lg:block" style={{ animationDuration: "7s" }}>
              <Vinyl size={190} />
            </div>
            <div
              className="animate-float absolute -bottom-8 -left-8 z-10 hidden rounded-2xl border border-border bg-elevated px-4 py-3 shadow-card sm:block"
              style={{ animationDelay: "-2.5s", animationDuration: "6s" }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Lyrics approved</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold">
                <Check className="size-4 text-success" /> v2 · Tere Sang
              </p>
            </div>

            <div className="gradient-border relative rounded-3xl bg-elevated p-5 shadow-card sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">Example song</p>
                  <p className="mt-0.5 text-sm text-fg-muted">
                    For his {labelFor(RELATIONSHIPS, hero.relationship).toLowerCase()} · {labelFor(GENRES, hero.genre)} · {labelFor(VOCALS, hero.vocals)} voice
                  </p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Gem className="size-5" />
                </span>
              </div>
              <AudioPlayer src={heroAudio.url} title={hero.title!} subtitle={`For ${hero.recipientName}, from ${hero.senderName}`} />
              <div className="mt-4 rounded-xl bg-muted/60 px-3 py-2">
                <Waveform bars={48} height={36} />
              </div>
              <div className="mt-4 max-h-44 overflow-hidden rounded-xl bg-muted/60 p-4 mask-[linear-gradient(to_bottom,black_55%,transparent)]">
                <LyricsView content={{ ...heroLyrics, sections: heroLyrics.sections.slice(3, 4) }} className="space-y-4 text-sm" />
              </div>
            </div>
          </div>
        </div>

        <div className="relative border-y border-border bg-elevated/70 py-3 backdrop-blur">
          <Marquee speed={40}>
            {marqueeItems.map((item, i) => (
              <span key={`${item}-${i}`} className="inline-flex items-center gap-3 text-sm font-medium text-fg-muted">
                {item}
                <span className="size-1.5 rounded-full bg-brand/60" />
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* ---------------- Stats ---------------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Reveal stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-elevated p-5 text-center">
              <p className="text-3xl font-extrabold tracking-tight text-brand sm:text-4xl">
                {s.prefix}
                <CountUp value={s.value} />
                {s.suffix}
              </p>
              <p className="mt-1 text-sm text-fg-muted">{s.label}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section id="how-it-works" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">How it works</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">From story to song in four steps</h2>
        </Reveal>
        <div className="relative mt-14">
          <FlowPath className="absolute inset-x-0 top-6 hidden h-24 w-full lg:block" />
          <Reveal stagger as="ol" className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((step, i) => (
              <li key={step.title} className="card-hover rounded-2xl border border-border bg-elevated p-5">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand ring-4 ring-bg">
                    <step.icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-fg-subtle">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-fg-muted">{step.text}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ---------------- Occasions ---------------- */}
      <section className="relative border-y border-border bg-muted/40">
        <Blobs variant="subtle" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Occasions</p>
              <h2 className="mt-2 text-3xl sm:text-4xl">Every moment deserves its own song</h2>
            </div>
            <Link href="/create" className="group inline-flex items-center gap-1 text-sm font-medium text-brand">
              Start with any occasion
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
          <Reveal stagger className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {OCCASIONS.map((o) => (
              <Link
                key={o.value}
                href={`/create?occasion=${o.value}`}
                className="card-hover group rounded-2xl border border-border bg-elevated p-4"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand transition-all duration-300 group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
                  {o.icon ? <o.icon className="size-5" /> : null}
                </span>
                <p className="mt-3 font-semibold transition-colors group-hover:text-brand">{o.label}</p>
                <p className="mt-0.5 text-xs text-fg-muted">{o.description}</p>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ---------------- Samples ---------------- */}
      <section id="samples" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <FloatingNotes count={4} />
        <Reveal className="relative mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Sample songs</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Hear what a story sounds like</h2>
          <p className="mt-3 text-fg-muted">Three songs made from three very different stories.</p>
        </Reveal>
        <Reveal stagger className="relative mt-12 grid gap-5 lg:grid-cols-3">
          {samples.map((song) => {
            const audio = song.assets.find((a) => a.assetType === "audio")!;
            const chorus = song.lyrics[0].content.sections.find((s) => s.type === "chorus")!;
            const occasion = OCCASIONS.find((o) => o.value === song.occasion)!;
            return (
              <div key={song.id} className="card-hover flex flex-col rounded-2xl border border-border bg-elevated p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-muted px-2.5 py-1 font-medium">{labelFor(RELATIONSHIPS, song.relationship)}</span>
                    <span className="rounded-full bg-muted px-2.5 py-1 font-medium">{labelFor(GENRES, song.genre)}</span>
                  </div>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    {occasion.icon ? <occasion.icon className="size-4" /> : null}
                  </span>
                </div>
                <AudioPlayer compact src={audio.url} title={song.title!} subtitle={`For ${song.recipientName}`} />
                <blockquote className="mt-4 border-l-2 border-brand pl-3 text-sm italic leading-relaxed text-fg-muted">
                  {chorus.lines.slice(0, 2).map((l, i) => (
                    <p key={i}>{l}</p>
                  ))}
                </blockquote>
                <Link href={`/songs/${song.id}`} className="group mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand">
                  Full lyrics
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            );
          })}
        </Reveal>
      </section>

      {/* ---------------- Pricing ---------------- */}
      <section id="pricing" className="relative scroll-mt-20 border-y border-border bg-muted/40">
        <Blobs variant="subtle" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Pricing</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Pay per song. No subscription.</h2>
            <p className="mt-3 text-fg-muted">Lyrics preview is always free. You pay only when you are ready to hear it sung.</p>
          </Reveal>
          <Reveal stagger className="mt-12 grid gap-5 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={cn(
                  "card-hover relative flex flex-col rounded-2xl border bg-elevated p-6",
                  plan.highlighted ? "gradient-border shadow-card lg:-translate-y-3 lg:scale-[1.03]" : "border-border",
                )}
              >
                {plan.highlighted ? (
                  <span className="animate-bounce-soft absolute -top-3 left-6 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white shadow">
                    Most popular
                  </span>
                ) : null}
                <h3 className="font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-fg-muted">{plan.tagline}</p>
                <p className="mt-5 text-4xl font-extrabold tracking-tight">{formatINR(plan.priceMinor)}</p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      {f}
                    </li>
                  ))}
                </ul>
                <LinkButton href="/create" variant={plan.highlighted ? "primary" : "outline"} className={cn("mt-8 w-full", plan.highlighted && "btn-shine")}>
                  Create a song
                </LinkButton>
              </div>
            ))}
          </Reveal>
          <p className="mt-8 text-center text-xs text-fg-subtle">Prices are illustrative for this prototype and include one audio generation.</p>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">FAQ</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Questions, answered</h2>
        </Reveal>
        <Reveal stagger className="mt-10 divide-y divide-border rounded-2xl border border-border bg-elevated">
          {FAQ.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {item.q}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-fg-subtle transition-transform duration-300 group-open:rotate-45 group-open:bg-brand-soft group-open:text-brand">
                  +
                </span>
              </summary>
              <p className="faq-body mt-3 text-sm leading-relaxed text-fg-muted">{item.a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <Reveal variant="scale">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-elevated p-10 text-center sm:p-16">
            <Blobs variant="cta" />
            <FloatingNotes count={5} />
            <div className="relative">
              <div className="mx-auto mb-6 w-fit">
                <Vinyl size={88} />
              </div>
              <h2 className="text-3xl sm:text-4xl">Someone is about to hear their name in a song.</h2>
              <p className="mx-auto mt-3 max-w-xl text-fg-muted">
                Start with the story. The lyrics preview is free, and you will know within minutes whether it feels right.
              </p>
              <LinkButton href="/create" size="lg" className="btn-shine mt-8" icon={<ArrowRight className="size-4" />}>
                Create your song on {BRAND.domain}
              </LinkButton>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

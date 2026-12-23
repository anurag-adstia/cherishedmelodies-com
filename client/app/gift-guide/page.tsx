import type { Metadata } from "next";
import Link from "next/link";
import { WEBSITE_CONFIG } from "../lib/constants";
import { DEFAULT_FUNNEL, quizPath } from "../lib/funnels";
import { siteChrome } from "../lib/html";

export const metadata: Metadata = {
  title: `7 Reasons a Personalized Song Is the Most Meaningful Gift – ${WEBSITE_CONFIG.NAME}`,
  description:
    "Why a custom song made from your own story makes a gift people keep: how it works, what it costs, and how to write a story that turns into a great song.",
};

const REASONS = [
  {
    title: "It's made from your story, not a template",
    body: "You share names, memories and the little details only the two of you know. The lyrics are written from those details, so the song couldn't be about anyone else.",
    img: "/videos/reaction-1.jpg",
  },
  {
    title: "It fits every occasion",
    body: "Birthdays, anniversaries, weddings, Mother's and Father's Day, graduations, a thank-you, or just because. Pick the occasion and the song is written for that moment.",
    img: "/videos/reaction-2.jpg",
  },
  {
    title: "You choose how it sounds",
    body: "Pop, country, R&B, rock, acoustic, piano ballad, hip-hop and more, with a male or female voice. If there's an artist they love, tell us and we'll aim for a similar feel.",
    img: "/videos/reaction-3.jpg",
  },
  {
    title: "You read the lyrics before anything is recorded",
    body: "After you answer a few questions you see the full lyrics. Something not quite right? Ask for a fix, and we rewrite them before the music is made.",
    img: "/videos/reaction-4.jpg",
  },
  {
    title: "You hear a free preview first",
    body: "Your song is produced and you listen to a free preview before paying anything. You also get one free change to the finished song if you'd like something adjusted.",
    img: "/videos/reaction-5.jpg",
  },
  {
    title: "It arrives fast, even last-minute",
    body: "Choose 72-hour or 1-day delivery. Your song is delivered by email with a page to listen, download and share it, so it works for gifts you need soon.",
    img: "/videos/reaction-6.jpg",
  },
  {
    title: "It's a gift they keep",
    body: "Flowers fade and gift cards get spent. A song is something they can play again on every anniversary, share with family, and keep forever. Add the printable lyrics to frame them.",
    img: "/videos/reaction-7.jpg",
  },
];

const STEPS = [
  "Tell us who the song is for, the occasion, and the style you want.",
  "Share a few qualities, favorite memories and a message from the heart.",
  "Review the lyrics and ask for any fixes.",
  "Listen to your free preview, then pick a delivery speed and order.",
];

const TIPS = [
  "Use specific details: a place, a nickname, an inside joke, a date.",
  "Mention one or two moments you both remember, not a list of twenty.",
  "Say what you'd want them to feel when they hear it.",
  "Keep names spelled the way you want them sung.",
];

// Gift guide: an ordinary article page, the same for every visitor, leading into funnel A.
export default function GiftGuide() {
  const { header, footer } = siteChrome(DEFAULT_FUNNEL);
  const start = quizPath(DEFAULT_FUNNEL);
  return (
    <div className="cm-page">
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: header }} />
      <main id="MainContent" role="main">
        <article className="cm-text-page cm-guide">
          <p className="cm-guide-kicker">Gift guide</p>
          <h1>7 reasons a personalized song is the most meaningful gift</h1>
          <p className="cm-guide-lede">
            Looking for a gift that actually means something? A song written from your own story is personal, fits any
            occasion, and is something they&apos;ll keep for years. Here&apos;s why, and how it works at {WEBSITE_CONFIG.NAME}.
          </p>
          <img className="cm-guide-hero" src="/videos/hero.jpg" alt="A man covers a smiling woman's eyes for a surprise" />

          <ol className="cm-guide-list">
            {REASONS.map((r, i) => (
              <li key={r.title} className="cm-guide-item">
                <img src={r.img} alt="" loading="lazy" />
                <div>
                  <h2>
                    <span className="cm-guide-num">{i + 1}.</span> {r.title}
                  </h2>
                  <p>{r.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <section className="cm-guide-box">
            <h2>How it works</h2>
            <ol>
              {STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <Link className="cm-text-cta" href={start}>
              Start your song
            </Link>
          </section>

          <section>
            <h2>Tips for a story that becomes a great song</h2>
            <ul>
              {TIPS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2>What does it cost?</h2>
            <p>
              Creating your song and listening to the preview is free. You only pay if you order it: 72-hour delivery is
              $39 and 1-day delivery is $69. You can add the printable lyrics (+$9) or a second version of your song
              (+$19).
            </p>
          </section>

          <section className="cm-guide-box cm-guide-final">
            <h2>Ready to make theirs?</h2>
            <p>It takes about five minutes to tell us their story.</p>
            <Link className="cm-text-cta" href={start}>
              Create your song
            </Link>
          </section>
        </article>
      </main>
      <div className="cm-page" dangerouslySetInnerHTML={{ __html: footer }} />
    </div>
  );
}

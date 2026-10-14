import { cn } from "@/lib/cn";

const NOTE_PATHS = [
  // eighth note
  "M9 3v10.55A4 4 0 1 0 11 17V7h4V3H9z",
  // beamed notes
  "M9 3v10.55A4 4 0 1 0 11 17V7l8-2v6.55A4 4 0 1 0 21 15V3L9 6z",
  // heart
  "M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z",
  // sparkle
  "M12 2l1.8 5.6L19.5 9l-5.7 1.4L12 16l-1.8-5.6L4.5 9l5.7-1.4z",
];

const NOTES: { x: string; y: string; size: number; delay: number; dur: number; path: number; color: string }[] = [
  { x: "4%", y: "12%", size: 22, delay: 0, dur: 7, path: 0, color: "var(--brand)" },
  { x: "90%", y: "62%", size: 16, delay: 1.2, dur: 9, path: 2, color: "var(--accent)" },
  { x: "86%", y: "6%", size: 14, delay: 2.1, dur: 8, path: 3, color: "#8b5cf6" },
  { x: "70%", y: "6%", size: 18, delay: 0.6, dur: 10, path: 1, color: "var(--accent)" },
  { x: "88%", y: "30%", size: 24, delay: 1.8, dur: 7.5, path: 0, color: "var(--brand)" },
  { x: "80%", y: "78%", size: 16, delay: 3, dur: 9.5, path: 3, color: "var(--brand)" },
  { x: "50%", y: "86%", size: 14, delay: 2.5, dur: 8.5, path: 2, color: "#8b5cf6" },
  { x: "40%", y: "40%", size: 12, delay: 4, dur: 11, path: 1, color: "var(--accent)" },
];

/** Little music notes and sparkles drifting around a section. */
export function FloatingNotes({ className, count = NOTES.length }: { className?: string; count?: number }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {NOTES.slice(0, count).map((n, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={n.size}
          height={n.size}
          className="animate-float-slow absolute hidden opacity-60 sm:block"
          style={{ left: n.x, top: n.y, animationDelay: `${n.delay}s`, animationDuration: `${n.dur}s`, color: n.color }}
        >
          <path d={NOTE_PATHS[n.path]} fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

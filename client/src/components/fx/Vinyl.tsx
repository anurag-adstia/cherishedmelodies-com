import { cn } from "@/lib/cn";

/** A spinning vinyl record, drawn in SVG. */
export function Vinyl({ className, spinning = true, size = 220 }: { className?: string; spinning?: boolean; size?: number }) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={cn(spinning && "animate-spin-slow", className)}
      aria-hidden
    >
      <defs>
        <radialGradient id="vinyl-sheen" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#3a3240" />
          <stop offset="60%" stopColor="#1b1620" />
          <stop offset="100%" stopColor="#0d0a10" />
        </radialGradient>
        <linearGradient id="vinyl-label" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" />
          <stop offset="100%" stopColor="var(--accent)" />
        </linearGradient>
        <linearGradient id="vinyl-light" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill="url(#vinyl-sheen)" />
      {[88, 80, 72, 64, 56, 48].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1" />
      ))}
      {[92, 84, 76, 68, 60, 52].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1" />
      ))}
      <path d="M100 2 A98 98 0 0 1 198 100 L100 100 Z" fill="url(#vinyl-light)" />
      <circle cx="100" cy="100" r="34" fill="url(#vinyl-label)" />
      <circle cx="100" cy="100" r="34" fill="none" stroke="#fff" strokeOpacity="0.35" />
      <path
        d="M93 88 v18 a4 4 0 1 1 -2 -3.5 V92 l14 -3 v14 a4 4 0 1 1 -2 -3.5 V84 z"
        fill="#fff"
        opacity="0.95"
      />
      <circle cx="100" cy="100" r="4" fill="#1b1620" />
    </svg>
  );
}

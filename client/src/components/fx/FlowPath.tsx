/**
 * A flowing dashed SVG path that runs behind the "how it works" steps on
 * desktop, animated so it looks like the story travelling to the song.
 */
export function FlowPath({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 120" className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="flow-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="var(--brand)" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <path
        d="M40 60 C 220 0, 380 120, 560 60 S 900 0, 1160 60"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M40 60 C 220 0, 380 120, 560 60 S 900 0, 1160 60"
        fill="none"
        stroke="url(#flow-grad)"
        strokeWidth="3"
        strokeLinecap="round"
        className="animate-dash"
      />
      <circle r="6" fill="var(--brand)">
        <animateMotion dur="7s" repeatCount="indefinite" path="M40 60 C 220 0, 380 120, 560 60 S 900 0, 1160 60" />
      </circle>
      <circle r="10" fill="var(--brand)" opacity="0.25">
        <animateMotion dur="7s" repeatCount="indefinite" path="M40 60 C 220 0, 380 120, 560 60 S 900 0, 1160 60" />
      </circle>
    </svg>
  );
}

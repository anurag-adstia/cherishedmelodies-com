import { cn } from "@/lib/cn";

/**
 * Animated SVG waveform. Bars pulse with staggered delays so it reads as
 * live audio. Pass `playing={false}` to freeze it at a resting shape.
 */
export function Waveform({
  bars = 32,
  className,
  playing = true,
  height = 48,
  gradient = true,
}: {
  bars?: number;
  className?: string;
  playing?: boolean;
  height?: number;
  gradient?: boolean;
}) {
  const width = bars * 6;
  const id = `wf-${bars}-${height}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("block w-full", className)}
      style={{ height }}
      preserveAspectRatio="none"
      aria-hidden
    >
      {gradient ? (
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--brand)" />
            <stop offset="55%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
      ) : null}
      {Array.from({ length: bars }).map((_, i) => {
        // A pleasant envelope: taller in the middle, shorter at the ends.
        const t = i / (bars - 1);
        const envelope = 0.35 + 0.65 * Math.sin(Math.PI * t);
        const jitter = 0.7 + 0.3 * Math.abs(Math.sin(i * 2.3));
        const h = Math.max(4, height * envelope * jitter);
        return (
          <rect
            key={i}
            x={i * 6 + 1}
            y={(height - h) / 2}
            width={4}
            height={h}
            rx={2}
            fill={gradient ? `url(#${id})` : "currentColor"}
            className={playing ? "wave-bar" : undefined}
            style={
              playing
                ? { animationDelay: `${(i % 7) * 0.12}s`, animationDuration: `${1.1 + (i % 5) * 0.15}s` }
                : { transform: "scaleY(0.35)", transformOrigin: "center" }
            }
          />
        );
      })}
    </svg>
  );
}

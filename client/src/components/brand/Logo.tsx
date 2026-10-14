import { cn } from "@/lib/cn";
import { BRAND } from "@/lib/brand";

/**
 * Brand mark: a single music note on a gold gradient tile.
 */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = `lg-${size}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn("shrink-0", className)} role="img" aria-label={BRAND.name}>
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c2417a" />
          <stop offset="100%" stopColor="#e8914a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id}-tile)`} />
      <g transform="translate(14 14) scale(1.5)" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="18" r="4" />
        <path d="M12 18V2l7 4" />
      </g>
    </svg>
  );
}

export function Logo({
  size = 36,
  className,
  wordmarkClassName,
}: {
  size?: number;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cn("whitespace-nowrap font-extrabold tracking-tight", wordmarkClassName)}>
        Melody <span className="font-medium text-brand">for</span> Two
      </span>
    </span>
  );
}

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Infinite horizontal scroller. Children are duplicated for a seamless loop. */
export function Marquee({ children, className, speed = 28 }: { children: ReactNode; className?: string; speed?: number }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden mask-[linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
        className,
      )}
    >
      <div className="animate-marquee flex w-max gap-4" style={{ animationDuration: `${speed}s` }}>
        <div className="flex shrink-0 gap-4">{children}</div>
        <div className="flex shrink-0 gap-4" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}

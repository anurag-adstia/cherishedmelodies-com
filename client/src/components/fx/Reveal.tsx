"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "up" | "left" | "right" | "scale";

/**
 * Fades/slides children in when they scroll into view.
 * Use `stagger` to animate direct children one after another.
 */
export function Reveal({
  children,
  className,
  variant = "up",
  delay = 0,
  stagger = false,
  as: Tag = "div",
  once = true,
}: {
  children: ReactNode;
  className?: string;
  variant?: Variant;
  delay?: number;
  stagger?: boolean;
  as?: ElementType;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.classList.add("is-visible");
            if (once) io.unobserve(el);
          } else if (!once) {
            el.classList.remove("is-visible");
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  const variantClass = {
    up: "",
    left: "reveal-left",
    right: "reveal-right",
    scale: "reveal-scale",
  }[variant];

  return (
    <Tag
      ref={ref}
      className={cn(stagger ? "stagger" : "reveal", variantClass, className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

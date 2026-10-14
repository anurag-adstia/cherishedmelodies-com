import { cn } from "@/lib/cn";

/** Soft, slowly morphing gradient blobs for section backgrounds. */
export function Blobs({ className, variant = "hero" }: { className?: string; variant?: "hero" | "cta" | "subtle" }) {
  const intensity = variant === "subtle" ? "opacity-50" : "opacity-80";
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <div
        className={cn(
          "animate-blob absolute -left-24 -top-24 h-[28rem] w-[28rem] bg-brand-soft blur-3xl",
          intensity,
        )}
      />
      <div
        className={cn(
          "animate-blob absolute -right-32 top-10 h-[26rem] w-[26rem] bg-accent-soft blur-3xl",
          intensity,
        )}
        style={{ animationDelay: "-5s", animationDuration: "17s" }}
      />
      <div
        className={cn(
          "animate-blob absolute bottom-[-10rem] left-1/3 h-[22rem] w-[22rem] bg-info-soft blur-3xl",
          variant === "subtle" ? "opacity-30" : "opacity-60",
        )}
        style={{ animationDelay: "-9s", animationDuration: "20s" }}
      />
      {variant !== "subtle" ? <div className="grid-dots absolute inset-0 opacity-60" /> : null}
    </div>
  );
}

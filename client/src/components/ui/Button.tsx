import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 disabled:bg-brand/50 disabled:translate-y-0",
  secondary: "bg-muted text-fg hover:bg-border disabled:opacity-60",
  outline: "border border-border-strong bg-elevated text-fg hover:bg-muted hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:translate-y-0",
  ghost: "text-fg-muted hover:bg-muted hover:text-fg disabled:opacity-60",
  danger: "bg-danger text-white hover:opacity-90 disabled:opacity-60",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2 rounded-xl",
};

interface StyleProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

function classesFor({ variant = "primary", size = "md", className }: StyleProps) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-all duration-200 select-none disabled:cursor-not-allowed",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({
  variant,
  size,
  icon,
  className,
  children,
  loading,
  disabled,
  type = "button",
  ref,
  ...rest
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={classesFor({ variant, size, className })} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function LinkButton({
  variant,
  size,
  icon,
  className,
  children,
  href,
  target,
  rel,
}: StyleProps & { href: string; target?: string; rel?: string }) {
  return (
    <Link href={href} target={target} rel={rel} className={classesFor({ variant, size, className })}>
      {icon}
      {children}
    </Link>
  );
}

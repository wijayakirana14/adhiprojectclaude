import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

type Variant = "primary" | "dark" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "xl";

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium no-underline " +
  "border border-transparent transition-[background-color,border-color,color,filter,opacity] duration-150 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:brightness-[1.08] active:brightness-[0.95]",
  // Same as primary: the design has one solid button colour. Kept as a name for existing call sites.
  dark: "bg-primary text-primary-foreground hover:brightness-[1.08] active:brightness-[0.95]",
  secondary: "border-border bg-surface text-ink hover:border-ink/25",
  ghost: "bg-transparent text-muted-foreground hover:bg-muted hover:text-ink",
  danger: "bg-danger text-[#f7f5ec] hover:brightness-[1.06]",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-4 text-sm",
  lg: "h-10 px-5 text-sm",
  xl: "h-12 px-6 text-[15px]",
};

interface Common {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
}

export function buttonClass({ variant = "primary", size = "md", block }: Common = {}) {
  return cn(base, variants[variant], sizes[size], block && "w-full");
}

export function Button({ variant, size, loading, block, className, children, disabled, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClass({ variant, size, block }), className)}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, block, className, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link {...rest} className={cn(buttonClass({ variant, size, block }), className)} />;
}

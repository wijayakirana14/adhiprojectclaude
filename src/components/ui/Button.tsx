import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";

type Variant = "primary" | "dark" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg" | "xl";

// One button pair a page (system.md): the filled primary in the action colour, and the secondary.
// "dark" is the primary on the inverse/admin ground; "ghost" is for in-panel tools only.
const base =
  "btn-motion inline-flex items-center justify-center gap-2 rounded-[8px] font-medium no-underline select-none whitespace-nowrap " +
  "cursor-pointer border border-transparent disabled:cursor-not-allowed disabled:opacity-55";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover hover:text-white",
  dark: "bg-ink text-white hover:bg-[color-mix(in_oklab,#141414_86%,#C3D7E5)] hover:text-white",
  secondary: "border-line-strong bg-surface text-ink hover:border-[color-mix(in_oklab,#141414_35%,transparent)] hover:bg-[color-mix(in_oklab,#fff_94%,#141414)] hover:text-ink",
  ghost: "bg-transparent text-ink hover:bg-chip hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "min-h-10 px-4 text-[15px]",
  md: "min-h-11 px-6 text-base",
  lg: "h-12 px-6 text-base",
  xl: "h-16 px-8 text-[20px]",
};

interface Common {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
}

export function buttonClass({ variant = "primary", size = "md", block }: Common = {}) {
  return cx(base, variants[variant], sizes[size], block && "w-full");
}

export function Button({ variant, size, loading, block, className, children, disabled, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClass({ variant, size, block }), className)}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, block, className, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link {...rest} className={cx(buttonClass({ variant, size, block }), className)} />;
}

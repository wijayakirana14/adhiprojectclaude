import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

export const inputClass =
  "w-full rounded-[8px] border border-line-strong bg-surface px-3.5 text-[15px] text-ink placeholder:text-faint " +
  "transition-[border-color,box-shadow] duration-150 hover:border-subtle " +
  "focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15 " +
  "disabled:cursor-not-allowed disabled:bg-chip disabled:text-subtle aria-[invalid=true]:border-err";

export function Field({
  id,
  label,
  help,
  error,
  children,
  className,
  labelClassName,
}: {
  id: string;
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cx("text-sm font-medium text-ink", labelClassName)}>
        {label}
      </label>
      {children}
      {error ? (
        <span id={`${id}-error`} className="text-[13px] leading-snug text-err-pill">
          {error}
        </span>
      ) : help ? (
        <span id={`${id}-help`} className="text-[13px] leading-[1.45] text-subtle">
          {help}
        </span>
      ) : null}
    </div>
  );
}

export function Input({ className, size = "md", ...rest }: Omit<ComponentProps<"input">, "size"> & { size?: "sm" | "md" | "lg" }) {
  const h = size === "lg" ? "h-12" : size === "sm" ? "h-10 rounded-lg text-sm" : "h-11 text-sm";
  return <input {...rest} className={cx(inputClass, h, className)} />;
}

export function Select({ className, ...rest }: ComponentProps<"select">) {
  return <select {...rest} className={cx(inputClass, "h-10 rounded-lg pr-8 text-sm", className)} />;
}

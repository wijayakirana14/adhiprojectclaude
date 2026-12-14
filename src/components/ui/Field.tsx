import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 " +
  "transition-[border-color,box-shadow] duration-150 hover:border-ink/25 " +
  "focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 " +
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-[invalid=true]:border-danger";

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
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm font-medium text-ink", labelClassName)}>
        {label}
      </label>
      {children}
      {error ? (
        <span id={`${id}-error`} className="text-[13px] leading-snug text-danger">
          {error}
        </span>
      ) : help ? (
        <span id={`${id}-help`} className="text-[12px] leading-[1.45] text-muted-foreground">
          {help}
        </span>
      ) : null}
    </div>
  );
}

export function Input({ className, size = "md", ...rest }: Omit<ComponentProps<"input">, "size"> & { size?: "sm" | "md" | "lg" }) {
  const h = size === "lg" ? "h-10" : size === "sm" ? "h-8 text-[13px]" : "h-9";
  return <input {...rest} className={cn(inputClass, h, className)} />;
}

export function Select({ className, ...rest }: ComponentProps<"select">) {
  return <select {...rest} className={cn(inputClass, "h-9 pr-8", className)} />;
}

"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";

export function OtpInput({
  value,
  onChange,
  onComplete,
  invalid,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  // Focus moves before React re-renders, so onFocus must read the latest value, not the render-time prop.
  const latest = useRef(value);
  latest.current = value;
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const commit = (next: string, focus: number) => {
    const clean = next.replace(/\D/g, "").slice(0, 6);
    latest.current = clean;
    onChange(clean);
    refs.current[Math.min(focus, 5)]?.focus();
    if (clean.length === 6) onComplete?.(clean);
  };

  return (
    <fieldset className="m-0 border-0 p-0" disabled={disabled}>
      <legend className="p-0 text-sm font-medium text-ink">{t.login.codeLabel}</legend>
      <div className="mt-2 flex gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoFocus={i === 0}
            maxLength={6}
            aria-label={fill(t.login.digit, { index: i + 1 })}
            aria-invalid={invalid || undefined}
            value={d}
            onFocus={(e) => {
              // Keep the code contiguous: never let focus land past the first empty box.
              if (i > latest.current.length) refs.current[latest.current.length]?.focus();
              else e.currentTarget.select();
            }}
            onChange={(e) => {
              let typed = e.currentTarget.value.replace(/\D/g, "");
              if (!typed) return;
              // Typing over an existing digit without a selection yields "old+new".
              if (d && typed.length === 2 && typed[0] === d) typed = typed.slice(1);
              // Handles one typed digit as well as a pasted / autofilled code.
              commit(value.slice(0, i) + typed + value.slice(i + typed.length), i + typed.length);
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace") {
                e.preventDefault();
                if (d) commit(value.slice(0, i) + value.slice(i + 1), i);
                else if (i > 0) commit(value.slice(0, i - 1) + value.slice(i), i - 1);
              } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              else if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
            }}
            className={cn(
              "tabular h-11 w-full min-w-0 rounded-md border bg-background text-center text-base text-ink",
              "transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20",
              "disabled:bg-muted disabled:text-muted-foreground",
              invalid ? "border-danger" : "border-border",
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/locale-provider";

export function CopyButton({ text, label, disabled }: { text: string; label: string; disabled?: boolean }) {
  const { t } = useLocale();
  const [state, setState] = useState<"ok" | "fail" | null>(null);

  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(null), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("fail");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 text-[12px] font-medium transition-colors duration-150 hover:bg-muted disabled:opacity-50",
        state === "fail" ? "text-danger" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {state === "ok" ? <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      <span aria-live="polite">{state === "ok" ? t.common.copied : state === "fail" ? t.common.copyFailed : label}</span>
    </button>
  );
}

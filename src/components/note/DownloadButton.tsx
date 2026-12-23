"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { exportFilename, saveBlob } from "@/lib/note-export";
import { useLocale } from "@/lib/i18n/locale-provider";

export interface DownloadFormat {
  ext: "docx" | "txt" | "png";
  label: string;
  create: () => Blob | Promise<Blob>;
}

/** One format downloads right away; several open a menu to choose from. */
export function DownloadButton({ title, section, label, disabled, formats }: { title: string; section: string; label: string; disabled?: boolean; formats: DownloadFormat[] }) {
  const { t } = useLocale();
  const [state, setState] = useState<"busy" | "ok" | "fail" | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const choice = formats.length > 1;

  useEffect(() => {
    if (!state || state === "busy") return;
    const timer = setTimeout(() => setState(null), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const download = async (format: DownloadFormat) => {
    setOpen(false);
    setState("busy");
    try {
      saveBlob(await format.create(), exportFilename(title, section, format.ext));
      setState("ok");
    } catch {
      setState("fail");
    }
  };

  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (e.key === "Tab") return setOpen(false);
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const entries = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    entries[(entries.indexOf(document.activeElement as HTMLElement) + step + entries.length) % entries.length]?.focus();
  };

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        ref={trigger}
        type="button"
        onClick={() => (choice ? setOpen((v) => !v) : void download(formats[0]!))}
        disabled={disabled || state === "busy"}
        aria-haspopup={choice ? "menu" : undefined}
        aria-expanded={choice ? open : undefined}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[12px] font-medium transition-colors duration-150 hover:bg-muted disabled:opacity-50",
          state === "fail" ? "text-danger" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {state === "ok" ? <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden /> : <Download className="size-3.5" aria-hidden />}
        <span aria-live="polite">{state === "ok" ? t.common.downloaded : state === "fail" ? t.common.downloadFailed : label}</span>
        {choice && <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.common.downloadFormat}
          onKeyDown={onMenuKey}
          className="panel-in absolute right-0 top-9 z-30 w-40 rounded-lg border border-border bg-surface p-1.5 shadow-[0_16px_40px_-18px_rgba(16,48,47,0.45)]"
        >
          {formats.map((format) => (
            <button
              key={format.ext}
              type="button"
              role="menuitem"
              onClick={() => void download(format)}
              className="flex w-full rounded-md px-2.5 py-2 text-left text-[13px] text-foreground/85 transition-colors hover:bg-muted"
            >
              {format.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

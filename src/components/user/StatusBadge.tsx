"use client";

import { AlertTriangle, Check } from "lucide-react";
import type { JobStatus } from "@/shared/contracts/api";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/locale-provider";

/** Note status for the user side. Completed notes show only a quiet check (the default state). */
export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const { t } = useLocale();

  if (status === "completed") {
    return <Check aria-label={t.status.completed} className={cn("size-3.5 shrink-0 text-success", className)} strokeWidth={3} />;
  }

  const failed = status === "failed";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-1.5 py-0.5 text-[11px] font-medium leading-none",
        failed
          ? "border-danger/30 bg-danger/10 text-danger"
          : status === "queued"
            ? "border-border bg-muted text-muted-foreground"
            : "border-processing/30 bg-processing/10 text-processing-ink",
        className,
      )}
    >
      {failed ? (
        <AlertTriangle className="size-3" aria-hidden />
      ) : (
        <span className={cn("inline-block size-1.5 rounded-full", status === "queued" ? "bg-muted-foreground" : "pulse-dot bg-processing")} />
      )}
      {t.status[status]}
    </span>
  );
}

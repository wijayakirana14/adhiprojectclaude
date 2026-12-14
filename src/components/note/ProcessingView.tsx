"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, Check, RotateCw } from "lucide-react";
import type { Job, JobStage, JobStatusView } from "@/shared/contracts/api";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { ButtonLink } from "@/components/ui/Button";

const STAGES: JobStage[] = ["transcription", "summary", "action_items", "mind_map"];

export function ProcessingView({ job, live }: { job: Job; live: JobStatusView }) {
  const { t, formatRelative, formatDuration } = useLocale();
  const failed = live.status === "failed";
  const retrying = live.status === "queued" && live.retryCount > 0;
  const queued = live.status === "queued" && !retrying;
  const activeIdx = live.stage ? STAGES.indexOf(live.stage) : -1;
  const pct = queued ? 0 : Math.max(0, Math.min(100, live.progress));
  const duration = formatDuration(job.audioDurationSec);

  const headline = retrying ? t.processing.retryingTitle : queued ? t.processing.queuedTitle : t.processing.title;
  const subline = retrying
    ? fill(t.processing.retryingAttempt, { attempt: live.retryCount + 1 })
    : queued
      ? live.queuePosition
        ? fill(t.processing.queuePosition, { position: live.queuePosition })
        : t.processing.startingSoon
      : activeIdx >= 0
        ? fill(t.processing.stepOf, { step: activeIdx + 1 })
        : t.processing.preparing;

  const errorText = (live.errorCode && t.processing.errors[live.errorCode]) || live.errorMessage || t.processing.failedFallback;

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:min-h-dvh">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-semibold leading-tight tracking-[-0.01em] text-ink">{job.title}</h1>
          <p suppressHydrationWarning className="tabular mt-0.5 text-[12px] text-muted-foreground">
            {fill(t.processing.uploaded, { when: formatRelative(job.createdAt), size: formatBytes(job.fileSizeBytes) })}
            {duration && ` · ${duration}`}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium",
            failed
              ? "border-danger/30 bg-danger/10 text-danger"
              : queued
                ? "border-border bg-muted text-muted-foreground"
                : "border-processing/30 bg-processing/10 text-processing-ink",
          )}
        >
          {failed ? (
            <>
              <AlertTriangle className="size-3" aria-hidden /> {t.processing.statusFailed}
            </>
          ) : (
            <>
              <span className={cn("size-1.5 rounded-full", queued ? "bg-muted-foreground" : "pulse-dot bg-processing")} />
              {queued ? t.processing.statusQueued : t.processing.statusProcessing}
            </>
          )}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[460px]">
          {failed ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-center shadow-soft">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-danger/10 text-danger">
                <AlertTriangle className="size-5" aria-hidden />
              </span>
              <h2 className="mt-3 text-[17px] font-semibold text-ink">{t.processing.failedTitle}</h2>
              <p className="mx-auto mt-1.5 max-w-[340px] text-sm leading-relaxed text-muted-foreground">
                {errorText} {t.processing.failedEmail}
              </p>
              <div className="mt-5 flex items-center justify-center">
                <ButtonLink href="/dashboard">{t.processing.uploadAnother}</ButtonLink>
              </div>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" aria-hidden /> {t.common.backToDashboard}
              </Link>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface p-6 shadow-soft">
              <div className="flex items-start justify-between gap-3" aria-live="polite">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">{headline}</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">{subline}</p>
                </div>
                <span className={cn("tabular text-[22px] font-medium leading-none", retrying ? "text-processing-ink" : "text-ink")}>{pct}%</span>
              </div>

              <div
                role="progressbar"
                aria-label={t.processing.progressLabel}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-4 h-1 w-full overflow-hidden rounded-full bg-border"
              >
                <div
                  className={cn("h-full rounded-full transition-[width] duration-700 ease-out", retrying ? "bg-processing" : "bg-primary")}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {retrying && (
                <div role="status" className="mt-4 flex items-start gap-2 rounded-md border border-processing/30 bg-processing/10 px-3 py-2 text-[12.5px] leading-relaxed text-processing-ink">
                  <RotateCw className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <span>{t.processing.retryingHint}</span>
                </div>
              )}

              <ol className="mt-6">
                {STAGES.map((key, i) => {
                  const [title, hint] = t.processing.stages[key];
                  const done = i < activeIdx;
                  const active = i === activeIdx && live.status === "processing";
                  const paused = i === activeIdx && retrying;
                  return (
                    <li key={key} className="relative flex gap-3 pb-6 last:pb-0">
                      {i < STAGES.length - 1 && (
                        <span
                          aria-hidden
                          className={cn("absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-[2px]", done ? "bg-primary/50" : "bg-border")}
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full border-2 bg-background transition-colors",
                          done && "border-primary bg-primary text-primary-foreground",
                          active && "ring-pulse border-primary",
                          paused && "border-processing",
                          !done && !active && !paused && "border-border",
                        )}
                      >
                        {done ? (
                          <Check className="size-3" strokeWidth={3} aria-hidden />
                        ) : active ? (
                          <span className="pulse-dot size-2 rounded-full bg-primary" />
                        ) : (
                          <span className={cn("size-1.5 rounded-full", paused ? "bg-processing" : "bg-border")} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className={cn("text-[13px] leading-5", active ? "font-semibold text-ink" : done ? "font-medium text-ink" : "text-muted-foreground")}>
                          {title}
                        </p>
                        <p className="text-[12px] text-muted-foreground">
                          {active ? hint : done ? t.processing.done : paused ? t.processing.waitingRetry : t.processing.waiting}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-6 border-t border-border pt-4 text-[12px] leading-relaxed text-muted-foreground">{t.processing.closeTabHint}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

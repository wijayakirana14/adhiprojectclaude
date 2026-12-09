import type { Job, JobStatusView } from "@/shared/contracts/api";
import { STAGES, formatBytes, formatDay, formatTime } from "@/lib/format";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconRetry, IconX } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

const FRIENDLY: Record<string, string> = {
  AUDIO_INVALID: "The audio file appears to be corrupt or unreadable.",
  AUDIO_TOO_LONG: "The recording is longer than 4 hours, which is the limit.",
  PROVIDER_REJECTED: "The AI provider rejected the request.",
  PROVIDER_TIMEOUT: "The AI provider kept timing out, even after retrying.",
  PROVIDER_RATE_LIMITED: "The AI provider was too busy, even after retrying.",
  PROVIDER_UNAVAILABLE: "The AI provider kept returning errors, even after retrying.",
  INVALID_MODEL_OUTPUT: "The AI returned a result we couldn't use.",
  CONFIG_INVALID: "Processing isn't configured correctly on this service.",
  INFRASTRUCTURE: "A temporary server problem kept interrupting processing.",
  STALLED: "Processing stopped responding several times, so it was stopped.",
};

function uploadedDay(iso: string) {
  const d = formatDay(iso);
  return d === "Today" || d === "Yesterday" ? d.toLowerCase() : `on ${d}`;
}

export function ProgressPanel({ job, live }: { job: Job; live: JobStatusView }) {
  const failed = live.status === "failed";
  const retrying = live.status === "queued" && live.retryCount > 0;
  const queued = live.status === "queued" && !retrying;
  const activeIdx = live.stage ? STAGES.findIndex((s) => s.key === live.stage) : -1;
  const pct = queued ? 0 : Math.max(0, Math.min(100, live.progress));

  const headline = retrying ? "Retrying shortly" : queued ? "Waiting in line" : (STAGES[activeIdx]?.headline ?? "Preparing audio");
  const subline = retrying
    ? `Attempt ${live.retryCount + 1} of 4`
    : queued
      ? live.queuePosition
        ? `Position ${live.queuePosition} in the queue`
        : "Starting soon"
      : activeIdx >= 0
        ? `Step ${activeIdx + 1} of 4`
        : "Getting the recording ready";

  return (
    <div className="flex flex-col gap-6 motion-safe:animate-enter">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[26px] font-medium [overflow-wrap:anywhere] sm:text-[30px]">{job.title}</h1>
        <div className="text-sm text-subtle">
          Uploaded {uploadedDay(job.createdAt)} at {formatTime(job.createdAt)} · {formatBytes(job.fileSizeBytes)}
        </div>
      </div>

      {failed ? (
        <Card className="flex flex-col gap-4 p-6 sm:p-7">
          <div className="flex items-start gap-3.5">
            <div className="flex size-11 flex-none items-center justify-center rounded-xl bg-err-soft text-err">
              <IconX size={22} />
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-xl font-medium">We couldn&apos;t process this recording</h2>
              <p className="text-base leading-[1.55] text-muted">
                {(live.errorCode && FRIENDLY[live.errorCode]) || live.errorMessage || "Something went wrong while processing."} We&apos;ve also
                sent you an email about it.
              </p>
            </div>
          </div>
          <ButtonLink href="/dashboard" className="self-start px-5 text-[15px]">
            Upload another file
          </ButtonLink>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-6 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1" aria-live="polite">
                <h2 className="text-xl font-medium">{headline}</h2>
                <div className="text-sm text-subtle">{subline}</div>
              </div>
              <span className={cx("font-display text-[28px] font-medium tabular-nums", retrying ? "text-warn" : "text-accent-ink")}>{pct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Processing progress"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-line"
            >
              <div
                className={cx("h-full rounded-full transition-[width] duration-700 ease-out", retrying ? "bg-warn-bar" : "bg-accent")}
                style={{ width: `${pct}%` }}
              />
            </div>

            {retrying && (
              <div role="status" className="flex items-start gap-2.5 rounded-[8px] bg-warn-soft px-3.5 py-3 text-sm leading-normal text-warn-ink">
                <IconRetry className="mt-px flex-none text-warn" />
                <span>
                  <strong className="font-medium">Retrying shortly.</strong> The last attempt hit a temporary problem. We&apos;ll try again
                  automatically — nothing you need to do.
                </span>
              </div>
            )}

            <ol className="flex flex-col gap-1">
              {STAGES.map((s, i) => {
                const done = i < activeIdx;
                const current = i === activeIdx && live.status === "processing";
                const paused = i === activeIdx && retrying;
                return (
                  <li key={s.key} className="flex items-center gap-3.5 py-2.5">
                    {done ? (
                      <span className="flex size-7 flex-none items-center justify-center rounded-full bg-ok">
                        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                          <path d="M3 7.3l2.6 2.6L11 4.4" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    ) : current ? (
                      <span className="flex size-7 flex-none items-center justify-center rounded-full border-2 border-accent">
                        <span className="size-2.5 rounded-full bg-accent motion-safe:animate-pulse-dot" />
                      </span>
                    ) : (
                      <span className={cx("size-7 flex-none rounded-full border-2", paused ? "border-warn-bar" : "border-dash")} />
                    )}
                    <span className={cx("text-[15px]", current ? "font-medium text-ink" : done ? "text-ink" : "text-subtle")}>{s.label}</span>
                    <span className="ml-auto text-[13px] text-subtle">
                      {done ? "Done" : current ? "In progress" : paused ? "Waiting to retry" : ""}
                      <span className="sr-only">{!done && !current && !paused ? "Not started" : ""}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
          <p className="text-sm leading-[1.55] text-subtle">
            This page updates on its own. You can close it — we&apos;ll email you when your notes are ready.
          </p>
        </>
      )}
    </div>
  );
}

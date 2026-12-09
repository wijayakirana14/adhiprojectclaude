import type { EmailStatus, JobStatus } from "@/shared/contracts/api";
import { STATUS_LABEL } from "@/lib/format";
import { cx } from "./cx";

const JOB: Record<JobStatus, string> = {
  completed: "bg-ok-soft text-ok-ink",
  processing: "bg-accent-soft text-accent-ink",
  queued: "bg-chip text-muted",
  failed: "bg-err-soft text-err-pill",
};

const MAIL: Record<EmailStatus, [string, string]> = {
  SENT: ["bg-ok-soft text-ok-ink", "Sent"],
  PENDING: ["bg-chip text-muted", "Pending"],
  FAILED: ["bg-err-soft text-err-pill", "Failed"],
};

const pill = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[13px] font-medium";

export function StatusPill({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span className={cx(pill, JOB[status], className)}>
      {status === "processing" && <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" aria-hidden="true" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function EmailStatusPill({ status }: { status: EmailStatus }) {
  const [c, label] = MAIL[status];
  return <span className={cx(pill, c)}>{label}</span>;
}

export function Badge({ tone, children }: { tone: "ok" | "warn" | "neutral"; children: React.ReactNode }) {
  const c = tone === "ok" ? "bg-ok-soft text-ok-ink" : tone === "warn" ? "bg-warn-soft text-warn-ink" : "bg-chip text-muted";
  return <span className={cx(pill, "px-2.5 py-1", c)}>{children}</span>;
}

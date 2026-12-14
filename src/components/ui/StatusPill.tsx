import type { EmailStatus, JobStatus } from "@/shared/contracts/api";
import { STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

/* Admin console pills (English only). The user side uses components/user/StatusBadge. */

const JOB: Record<JobStatus, string> = {
  completed: "border-success/30 bg-success/10 text-success",
  processing: "border-processing/30 bg-processing/10 text-processing-ink",
  queued: "border-border bg-muted text-muted-foreground",
  failed: "border-danger/30 bg-danger/10 text-danger",
};

const MAIL: Record<EmailStatus, [string, string]> = {
  SENT: ["border-success/30 bg-success/10 text-success", "Sent"],
  PENDING: ["border-border bg-muted text-muted-foreground", "Pending"],
  FAILED: ["border-danger/30 bg-danger/10 text-danger", "Failed"],
};

const pill = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4";

export function StatusPill({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span className={cn(pill, JOB[status], className)}>
      {status === "processing" && <span className="pulse-dot size-1.5 rounded-full bg-processing" aria-hidden="true" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function EmailStatusPill({ status }: { status: EmailStatus }) {
  const [c, label] = MAIL[status];
  return <span className={cn(pill, c)}>{label}</span>;
}

export function Badge({ tone, children }: { tone: "ok" | "warn" | "neutral"; children: React.ReactNode }) {
  const c =
    tone === "ok"
      ? "border-success/30 bg-success/10 text-success"
      : tone === "warn"
        ? "border-processing/30 bg-processing/10 text-processing-ink"
        : "border-border bg-muted text-muted-foreground";
  return <span className={cn(pill, c)}>{children}</span>;
}

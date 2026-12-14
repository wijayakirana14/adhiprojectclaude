import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "error" | "warn" | "success";

const tones: Record<Tone, string> = {
  error: "border-danger/25 bg-danger-soft text-danger",
  warn: "border-processing/30 bg-processing/10 text-processing-ink",
  success: "border-success/25 bg-success-soft text-success",
};

const icons: Record<Tone, ReactNode> = {
  error: <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />,
  warn: <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />,
  success: <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />,
};

export function Alert({
  tone = "error",
  title,
  children,
  className,
  icon = true,
  live = tone === "error" ? "alert" : "status",
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  icon?: boolean | ReactNode;
  live?: "alert" | "status";
}) {
  return (
    <div role={live} className={cn("flex items-start gap-2 rounded-md border px-3 py-2 text-[13px] leading-relaxed", tones[tone], className)}>
      {icon === true ? icons[tone] : icon || null}
      <span>
        {title && <strong className="font-semibold">{title} </strong>}
        {children}
      </span>
    </div>
  );
}

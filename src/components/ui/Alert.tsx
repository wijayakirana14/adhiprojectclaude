import type { ReactNode } from "react";
import { cx } from "./cx";

type Tone = "error" | "warn" | "success";

const tones: Record<Tone, { box: string; icon: string }> = {
  error: { box: "bg-err-soft text-err-ink", icon: "#B0281C" },
  warn: { box: "bg-warn-soft text-warn-ink", icon: "#8A5300" },
  success: { box: "bg-ok-soft text-ok-ink", icon: "#1D6B46" },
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
  const t = tones[tone];
  return (
    <div role={live} className={cx("flex items-start gap-2.5 rounded-[8px] px-3.5 py-3 text-sm leading-[1.5]", t.box, className)}>
      {icon === true ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.icon} strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="mt-px flex-none">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16.5v.01" />
        </svg>
      ) : (
        icon || null
      )}
      <span>
        {title && <strong className="font-medium">{title} </strong>}
        {children}
      </span>
    </div>
  );
}

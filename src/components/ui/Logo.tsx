import { cx } from "./cx";

/** The dealt mark: "arc". Drawn in the action colour, or the ground's ink on the inverse ground. */
export function LogoMark({ size = 22, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="flex-none">
      <path d="M2.5 21.5V12a9.5 9.5 0 0 1 19 0v9.5h-6V12a3.5 3.5 0 0 0-7 0v9.5z" fill={inverted ? "#C3D7E5" : "#0F5257"} />
    </svg>
  );
}

export function Logo({ className, label = "AI Notetaker", inverted }: { className?: string; label?: string; inverted?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-2 whitespace-nowrap", inverted ? "text-white" : "text-ink", className)}>
      <LogoMark inverted={inverted} />
      <span className="font-display text-[20px] font-medium tracking-[-0.02em]">{label}</span>
    </span>
  );
}

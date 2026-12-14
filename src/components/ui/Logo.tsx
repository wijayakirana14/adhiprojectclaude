import { AudioLines } from "lucide-react";
import { cn } from "@/lib/utils";

/** The mark: an audio waveform in a rounded square (from the recordcraft-main design). */
export function LogoMark({ size = 24, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: Math.round(size / 4) }}
      className={cn("grid shrink-0 place-items-center", inverted ? "bg-deep-ink text-deep" : "bg-primary text-primary-foreground")}
    >
      <AudioLines style={{ width: size * 0.58, height: size * 0.58 }} />
    </span>
  );
}

export function Logo({ className, label = "RecordCraft", inverted, size = 26 }: { className?: string; label?: string; inverted?: boolean; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", inverted ? "text-deep-ink" : "text-ink", className)}>
      <LogoMark inverted={inverted} size={size} />
      <span className="text-[16px] font-semibold tracking-[-0.03em]">{label}</span>
    </span>
  );
}

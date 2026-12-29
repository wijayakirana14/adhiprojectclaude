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

/** The help chat's mark: the waveform inside a speech bubble, with a gold spark for the AI assistant. */
export function ChatMark({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" className="shrink-0">
      <path d="M13 5h12a11 11 0 0 1 11 11v5a11 11 0 0 1-11 11H15.5L8.6 37.2A1 1 0 0 1 7 36.4v-6.2A11 11 0 0 1 2 21v-5A11 11 0 0 1 13 5Z" className="fill-primary" />
      <path d="M10 17v3M14.5 14v9M19 11v15M23.5 15v7M28 17v3" strokeWidth={2.4} strokeLinecap="round" className="stroke-primary-foreground" />
      <path d="M32.5 1c.7 4 2.5 5.8 6.5 6.5-4 .7-5.8 2.5-6.5 6.5-.7-4-2.5-5.8-6.5-6.5 4-.7 5.8-2.5 6.5-6.5Z" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" className="fill-processing stroke-surface" />
    </svg>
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

import { cn } from "@/lib/utils";

export function Spinner({ className, size = 14 }: { className?: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn("inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

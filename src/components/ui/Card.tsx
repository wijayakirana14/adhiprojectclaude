import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={cn("rounded-xl border border-border bg-surface", className)} />;
}

export function EmptyState({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("flex flex-col items-center gap-1.5 px-6 py-12 text-center", className)}>
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {children && <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">{children}</p>}
    </Card>
  );
}

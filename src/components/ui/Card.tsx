import type { ComponentProps } from "react";
import { cx } from "./cx";

export function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={cx("rounded-[20px] border border-line bg-surface", className)} />;
}

export function EmptyState({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <Card className={cx("flex flex-col items-center gap-1.5 px-6 py-12 text-center", className)}>
      <h2 className="text-[17px] font-medium">{title}</h2>
      {children && <p className="max-w-md text-sm leading-relaxed text-subtle">{children}</p>}
    </Card>
  );
}

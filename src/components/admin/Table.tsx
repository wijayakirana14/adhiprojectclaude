import type { ComponentProps } from "react";
import { cx } from "@/components/ui/cx";

export function TableCard({ className, minWidth, children }: { className?: string; minWidth: number; children: React.ReactNode }) {
  return (
    <div className={cx("overflow-x-auto rounded-[20px] border border-line bg-surface", className)} tabIndex={0} role="region" aria-label="Scrollable table">
      <table className="w-full border-collapse text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function Th({ className, ...rest }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      {...rest}
      className={cx("border-b border-line px-4 py-3 text-left text-[13px] font-medium text-subtle", className)}
    />
  );
}

export function Td({ className, ...rest }: ComponentProps<"td">) {
  return <td {...rest} className={cx("border-b border-line-soft px-4 py-3", className)} />;
}

export function LoadMore({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="min-h-10 cursor-pointer rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:text-subtle"
      >
        {loading ? "Loading…" : "Load more"}
      </button>
    </div>
  );
}

export function LoadingRow({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-surface px-6 py-10 text-center text-sm text-subtle" role="status">
      {label}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { JobListItem } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { formatDay, formatMinutes } from "@/lib/format";
import { useInterval } from "@/lib/hooks";
import { StatusPill } from "@/components/ui/StatusPill";
import { IconPlus } from "@/components/ui/Icons";
import { Spinner } from "@/components/ui/Spinner";
import { cx } from "@/components/ui/cx";
import { useSession } from "./UserSession";

export function NoteHistory({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { historyVersion } = useSession();
  const [items, setItems] = useState<JobListItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const page = await api.listJobs(null, 25);
      setItems(page.items);
      setCursor(page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, historyVersion]);

  const anyActive = !!items?.some((i) => i.status === "queued" || i.status === "processing");
  useInterval(load, 8000, anyActive);

  const more = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await api.listJobs(cursor, 25);
      setItems((prev) => [...(prev ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-[13px] font-medium text-subtle">Your notes</h2>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-label="New note"
          className="btn-motion flex size-10 items-center justify-center rounded-[8px] border border-line-strong bg-surface text-ink hover:text-ink"
        >
          <IconPlus />
        </Link>
      </div>

      {items === null && !error && (
        <div className="flex items-center gap-2 px-2 py-4 text-sm text-subtle" role="status">
          <Spinner /> Loading notes…
        </div>
      )}
      {error && items === null && (
        <p className="px-2 text-sm text-err-pill">
          Couldn&apos;t load your notes.{" "}
          <button type="button" className="cursor-pointer font-medium text-accent underline" onClick={() => void load()}>
            Retry
          </button>
        </p>
      )}

      {items && items.length === 0 && (
        <div className="m-2 rounded-[12px] border border-dashed border-dash px-4 py-5 text-center text-base leading-normal text-subtle">
          No notes yet. Your uploads will appear here, newest first.
        </div>
      )}

      {items && items.length > 0 && (
        <nav aria-label="Note history" className="flex flex-col gap-0.5">
          {items.map((n) => {
            const href = `/notes/${n.id}`;
            const active = pathname === href;
            const minutes = formatMinutes(n.audioDurationSec);
            return (
              <Link
                key={n.id}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex flex-col gap-1.5 rounded-[12px] border border-transparent px-3 py-2.5 text-ink no-underline transition-colors duration-150 hover:bg-surface/60 hover:text-ink",
                  active && "border-line bg-surface hover:bg-surface",
                )}
              >
                <span className="truncate text-[15px] font-medium leading-[1.35]">{n.title}</span>
                <span className="flex items-center gap-2 text-[13px] text-subtle">
                  <StatusPill status={n.status} className="px-2 py-0.5" />
                  <span>
                    {formatDay(n.createdAt)}
                    {minutes && ` · ${minutes}`}
                  </span>
                </span>
              </Link>
            );
          })}
          {cursor && (
            <button
              type="button"
              onClick={() => void more()}
              disabled={loadingMore}
              className="mt-2 min-h-10 cursor-pointer rounded-lg text-sm font-medium text-accent hover:bg-chip disabled:text-subtle"
            >
              {loadingMore ? "Loading…" : "Show older notes"}
            </button>
          )}
        </nav>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { AdminJobItem, QueueHealth } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { useInterval } from "@/lib/hooks";
import { PROVIDER_LABEL, formatClock, formatDuration, formatRelative } from "@/lib/format";
import { PageHead } from "@/components/admin/AdminShell";
import { LoadingRow, TableCard, Td, Th } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/Card";
import { StatusPill } from "@/components/ui/StatusPill";
import { cx } from "@/components/ui/cx";

export function OverviewView() {
  const [health, setHealth] = useState<QueueHealth | null>(null);
  const [queueDown, setQueueDown] = useState(false);
  const [jobs, setJobs] = useState<AdminJobItem[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const [h, j] = await Promise.allSettled([api.queueHealth(), api.adminJobs({ limit: 6 })]);
    if (h.status === "fulfilled") {
      setHealth(h.value);
      setQueueDown(false);
    } else setQueueDown(true);
    if (j.status === "fulfilled") setJobs(j.value.items);
    setUpdatedAt(Date.now());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useInterval(load, 10_000, true);
  useInterval(() => tick((n) => n + 1), 5_000, true);

  const v = (n: number | undefined) => (queueDown || n === undefined ? "—" : String(n));
  const cards = [
    { label: "Waiting", value: v(health?.waiting), note: "In the pipeline queue", color: "text-ink" },
    { label: "Active", value: v(health?.active), note: "Being processed now", color: "text-accent-ink" },
    { label: "Delayed", value: v(health?.delayed), note: "Waiting to retry", color: "text-warn" },
    { label: "Failed", value: health ? String(health.failed) : "—", note: "All time, from the database", color: "text-err-pill" },
  ];

  const ago = updatedAt ? Math.round((Date.now() - updatedAt) / 1000) : null;

  return (
    <>
      <PageHead title="Overview" aside={ago === null ? "Loading…" : ago < 10 ? "Updated a few seconds ago" : `Updated ${ago}s ago`} />

      {queueDown && (
        <Alert title="Queue unavailable.">
          Can&apos;t reach Redis, so new uploads are being rejected. Queue counts will return when the connection is back.
        </Alert>
      )}

      <section aria-label="Queue health" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col gap-2 rounded-[20px] border border-line bg-surface px-4 py-4 sm:px-5">
            <span className="text-[13px] font-medium text-subtle">{c.label}</span>
            <span className={cx("font-display text-[30px] font-medium tabular-nums sm:text-[34px]", c.color)}>{c.value}</span>
            <span className="text-[13px] text-subtle">{c.note}</span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Recent jobs</h2>
          <Link href="/admin/jobs" className="inline-flex min-h-11 items-center text-sm font-medium no-underline">
            View all jobs
          </Link>
        </div>
        {jobs === null ? (
          <LoadingRow />
        ) : jobs.length === 0 ? (
          <EmptyState title="No jobs yet">Jobs appear here once users upload recordings.</EmptyState>
        ) : (
          <TableCard minWidth={760}>
            <thead>
              <tr>
                <Th>Status</Th>
                <Th>User</Th>
                <Th>Audio</Th>
                <Th>Processing</Th>
                <Th>Provider</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <Td>
                    <StatusPill status={j.status} />
                  </Td>
                  <Td>{j.userEmail}</Td>
                  <Td className="tabular-nums">{formatClock(j.audioDurationSec)}</Td>
                  <Td className="tabular-nums">{formatDuration(j.processingTimeSec)}</Td>
                  <Td>{j.providerUsed ? PROVIDER_LABEL[j.providerUsed] : "—"}</Td>
                  <Td className="text-subtle">{formatRelative(j.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </TableCard>
        )}
      </section>
    </>
  );
}

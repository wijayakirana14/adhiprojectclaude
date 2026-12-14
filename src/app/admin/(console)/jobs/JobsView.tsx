"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import type { AdminJobItem, JobStatus } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { PROVIDER_LABEL, STAGE_LABEL, formatClock, formatDuration, formatStamp } from "@/lib/format";
import { PageHead } from "@/components/admin/AdminShell";
import { LoadMore, LoadingRow, TableCard, Td, Th } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/Card";
import { IconChevron } from "@/components/ui/Icons";
import { StatusPill } from "@/components/ui/StatusPill";
import { cx } from "@/components/ui/cx";

const FILTERS: Array<{ label: string; value: JobStatus | null }> = [
  { label: "All", value: null },
  { label: "Queued", value: "queued" },
  { label: "Processing", value: "processing" },
  { label: "Completed", value: "completed" },
  { label: "Failed", value: "failed" },
];

function stageProvidersText(j: AdminJobItem): string {
  if (!j.stageProviders || Object.keys(j.stageProviders).length === 0) return "none — failed before any AI call";
  return Object.entries(j.stageProviders)
    .map(([stage, p]) => `${stage}: ${p.role} ${p.host} ${p.model}`)
    .join("\n");
}

export function JobsView() {
  const [filter, setFilter] = useState<JobStatus | null>(null);
  const [rows, setRows] = useState<AdminJobItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async (status: JobStatus | null) => {
    setRows(null);
    setError(false);
    try {
      const page = await api.adminJobs({ status, limit: 25 });
      setRows(page.items);
      setCursor(page.nextCursor);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const more = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await api.adminJobs({ status: filter, cursor, limit: 25 });
      setRows((r) => [...(r ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <PageHead title="Jobs" aside="Newest first" />

      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const on = filter === f.value;
          return (
            <button
              key={f.label}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f.value)}
              className={cx(
                "min-h-11 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition-colors sm:min-h-9",
                on ? "border-primary bg-primary text-primary-foreground" : "border-dash bg-surface text-ink hover:border-subtle",
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {error && <Alert>Couldn&apos;t load jobs. Refresh the page to try again.</Alert>}

      {rows === null && !error ? (
        <LoadingRow />
      ) : rows && rows.length === 0 ? (
        <EmptyState title="No jobs match this filter">Try another status, or wait for new uploads.</EmptyState>
      ) : rows ? (
        <>
          <TableCard minWidth={980}>
            <thead>
              <tr>
                <Th>Status</Th>
                <Th>User</Th>
                <Th>Audio</Th>
                <Th>Processing</Th>
                <Th>Provider</Th>
                <Th>Retries</Th>
                <Th>Error</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((j) => {
                const expanded = open === j.id;
                return (
                  <Fragment key={j.id}>
                    <tr className={expanded ? "bg-err-row" : undefined}>
                      <Td>
                        <StatusPill status={j.status} />
                      </Td>
                      <Td>{j.userEmail}</Td>
                      <Td className="tabular-nums">{formatClock(j.audioDurationSec)}</Td>
                      <Td className="tabular-nums">{formatDuration(j.processingTimeSec)}</Td>
                      <Td>{j.providerUsed ? PROVIDER_LABEL[j.providerUsed] : "—"}</Td>
                      <Td className="tabular-nums">
                        {j.retryCount}
                        {j.watchdogCount > 0 && <span className="text-subtle"> · {j.watchdogCount} requeued</span>}
                      </Td>
                      <Td className="py-1.5">
                        {j.errorCode ? (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={`err-${j.id}`}
                            onClick={() => setOpen(expanded ? null : j.id)}
                            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 py-2 font-mono text-[13px] font-medium text-err-pill"
                          >
                            {j.errorCode}
                            <IconChevron size={14} className={cx("transition-transform", expanded && "rotate-180")} />
                          </button>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-subtle">{formatStamp(j.createdAt)}</Td>
                    </tr>
                    {expanded && (
                      <tr id={`err-${j.id}`} className="bg-err-row">
                        <td colSpan={8} className="border-b border-line px-5 pb-5 pt-4">
                          <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 text-[13px]">
                            <div className="flex flex-col gap-1">
                              <dt className="text-subtle">Error message</dt>
                              <dd className="text-sm leading-normal">{j.errorMessage ?? "—"}</dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-subtle">Failed at stage</dt>
                              <dd className="text-sm">{j.stage ? STAGE_LABEL[j.stage] : "Prepare (before transcription)"}</dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-subtle">Provider per stage</dt>
                              <dd className="whitespace-pre-line font-mono text-sm leading-normal">{stageProvidersText(j)}</dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-subtle">Job id</dt>
                              <dd className="select-all font-mono text-sm">{j.id}</dd>
                            </div>
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </TableCard>
          {cursor && <LoadMore onClick={() => void more()} loading={loadingMore} />}
        </>
      ) : null}
    </>
  );
}

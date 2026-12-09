"use client";

import { useCallback, useEffect, useState } from "react";
import type { UsageResponse } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { formatUsd } from "@/lib/format";
import { PageHead } from "@/components/admin/AdminShell";
import { LoadingRow, TableCard, Td, Th } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";

function currentMonthUtc(): { from: string; to: string } {
  const n = new Date();
  const y = n.getUTCFullYear();
  const m = n.getUTCMonth();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { from: iso(new Date(Date.UTC(y, m, 1))), to: iso(new Date(Date.UTC(y, m + 1, 0))) };
}

export function UsageView() {
  const [range, setRange] = useState(currentMonthUtc);
  const [draft, setDraft] = useState(range);
  const [data, setData] = useState<UsageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (r: { from: string; to: string }) => {
    setData(null);
    setError(null);
    try {
      setData(await api.usage(r.from, r.to));
    } catch {
      setError("Couldn't load usage. Try again.");
    }
  }, []);

  useEffect(() => {
    void load(range);
  }, [range, load]);

  const invalid = draft.from > draft.to;
  const totals = data?.totals;

  return (
    <>
      <PageHead title="Usage">
        Completed jobs only. Costs are estimates from the price rates in Settings; failed and retried calls aren&apos;t counted.
      </PageHead>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) setRange(draft);
        }}
      >
        <Field id="from" label="From (UTC)" labelClassName="text-[13px]">
          <Input id="from" type="date" size="sm" required value={draft.from} max={draft.to} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
        </Field>
        <Field id="to" label="To (UTC)" labelClassName="text-[13px]">
          <Input id="to" type="date" size="sm" required value={draft.to} min={draft.from} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
        </Field>
        <Button type="submit" variant="dark" size="sm" className="rounded-lg" disabled={invalid}>
          Apply
        </Button>
        <button
          type="button"
          onClick={() => {
            const r = currentMonthUtc();
            setDraft(r);
            setRange(r);
          }}
          className="min-h-10 cursor-pointer text-[13px] text-subtle underline-offset-2 hover:text-ink hover:underline"
        >
          Reset to current month
        </button>
      </form>

      {error && <Alert>{error}</Alert>}

      <section aria-label="Totals" className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        {[
          { label: "Completed jobs", value: totals ? totals.jobCount.toLocaleString("en-US") : "—" },
          { label: "Audio minutes", value: totals ? totals.audioMinutes.toLocaleString("en-US") : "—" },
          { label: "Estimated cost", value: totals ? formatUsd(totals.estimatedCostUsd) : "—" },
        ].map((t) => (
          <div key={t.label} className="flex flex-col gap-1.5 rounded-[20px] border border-line bg-surface px-5 py-4">
            <span className="text-[13px] font-medium text-subtle">{t.label}</span>
            <span className="font-display text-[30px] font-medium tabular-nums">{t.value}</span>
          </div>
        ))}
      </section>

      {data === null && !error ? (
        <LoadingRow />
      ) : data && data.items.length === 0 ? (
        <EmptyState title="No usage in this period">No jobs completed between these dates.</EmptyState>
      ) : data ? (
        <TableCard minWidth={620}>
          <thead>
            <tr>
              <Th>User</Th>
              <Th className="text-right">Jobs</Th>
              <Th className="text-right">Audio minutes</Th>
              <Th className="text-right">Est. cost (USD)</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={r.userId}>
                <Td>{r.userEmail}</Td>
                <Td className="text-right tabular-nums">{r.jobCount}</Td>
                <Td className="text-right tabular-nums">{r.audioMinutes.toLocaleString("en-US")}</Td>
                <Td className="text-right tabular-nums">{formatUsd(r.estimatedCostUsd)}</Td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      ) : null}
    </>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminGrantItem, GrantStatus, PlanCode } from "@/shared/contracts/api";
import { PLAN_CODES, PLANS } from "@/shared/billing/plans";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { formatDate, formatHours, formatIdr } from "@/lib/format";
import { PageHead } from "@/components/admin/AdminShell";
import { LoadMore, LoadingRow, TableCard, Td, Th } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Input, Select } from "@/components/ui/Field";

const PLAN_NAME: Record<PlanCode, string> = { PACK: "One-time pack", PERSONAL: "Personal", PRO: "Pro" };
const STATUS_LABEL: Record<GrantStatus, string> = { active: "Active", upcoming: "Upcoming", used: "Used up", expired: "Expired", cancelled: "Cancelled" };

type Pending = { kind: "grant" } | { kind: "cancel"; grant: AdminGrantItem };

export function PlansView() {
  const [rows, setRows] = useState<AdminGrantItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<PlanCode>("PERSONAL");
  const [afterCurrent, setAfterCurrent] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const page = await api.adminPlans();
      setRows(page.items);
      setCursor(page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const more = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await api.adminPlans(cursor);
      setRows((r) => [...(r ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } catch {
      setError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const open = (next: Pending) => {
    setActionError(null);
    setDone(null);
    setPending(next);
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      if (pending.kind === "grant") {
        const { grant } = await api.grantPlan({ email: email.trim(), plan, afterCurrent, note: note.trim() || undefined });
        setDone(`${PLAN_NAME[grant.plan]} for ${grant.userEmail} runs from ${formatDate(grant.startsAt)} to ${formatDate(grant.expiresAt)}.`);
        setEmail("");
        setNote("");
        setAfterCurrent(false);
      } else {
        await api.cancelPlan(pending.grant.id);
        setDone(`${PLAN_NAME[pending.grant.plan]} for ${pending.grant.userEmail} was cancelled.`);
      }
      setPending(null);
      void load();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Plans">Activate a plan after you receive the payment. Payments themselves are not recorded or checked here.</PageHead>

      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            open({ kind: "grant" });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="plan-email" label="User email" help="The user must have signed in at least once.">
              <Input id="plan-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field id="plan-code" label="Plan">
              <Select id="plan-code" value={plan} onChange={(e) => setPlan(e.target.value as PlanCode)}>
                {PLAN_CODES.map((code) => (
                  <option key={code} value={code}>
                    {PLAN_NAME[code]} · {formatIdr(PLANS[code].priceIdr)} · {formatHours(PLANS[code].quotaSec)} · {PLANS[code].days} days
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="plan-note" label="Note (optional)" help="For example a transfer reference. Only admins see it.">
              <Input id="plan-note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <label className="flex items-start gap-2.5 self-center text-sm text-ink">
              <input type="checkbox" className="mt-1" checked={afterCurrent} onChange={(e) => setAfterCurrent(e.target.checked)} />
              <span>
                Start when the current monthly plan ends
                <span className="block text-[12px] text-muted-foreground">Starts now if there is none.</span>
              </span>
            </label>
          </div>
          <div>
            <Button type="submit">Activate plan</Button>
          </div>
        </form>
      </Card>

      {done && <Alert tone="success">{done}</Alert>}
      {error && <Alert>Couldn&apos;t load the plans. Refresh the page to try again.</Alert>}

      {rows === null && !error ? (
        <LoadingRow />
      ) : rows && rows.length === 0 ? (
        <EmptyState title="No plans yet">Plans you activate will be listed here. Everyone has the free monthly quota without a plan.</EmptyState>
      ) : rows ? (
        <>
          <TableCard minWidth={900}>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th className="text-right">Used</Th>
                <Th>Period</Th>
                <Th>Note</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td>{r.userEmail}</Td>
                  <Td className="whitespace-nowrap">
                    {PLAN_NAME[r.plan]}
                    <span className="block text-[12px] text-subtle">{formatIdr(r.priceIdr)}</span>
                  </Td>
                  <Td>{STATUS_LABEL[r.status]}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    {formatHours(r.usedSec)} / {formatHours(r.quotaSec)}
                  </Td>
                  <Td className="whitespace-nowrap text-subtle">
                    {formatDate(r.startsAt)} – {formatDate(r.expiresAt)}
                  </Td>
                  <Td className="max-w-[200px] [overflow-wrap:anywhere]">{r.note ?? "—"}</Td>
                  <Td className="text-right">
                    {(r.status === "active" || r.status === "upcoming") && (
                      <Button variant="ghost" size="sm" aria-label={`Cancel ${PLAN_NAME[r.plan]} for ${r.userEmail}`} onClick={() => open({ kind: "cancel", grant: r })}>
                        Cancel
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableCard>
          {cursor && <LoadMore onClick={() => void more()} loading={loadingMore} />}
        </>
      ) : null}

      {pending && (
        <ConfirmDialog
          title={pending.kind === "grant" ? "Activate this plan?" : "Cancel this plan?"}
          confirmLabel={pending.kind === "grant" ? "Activate" : "Cancel plan"}
          cancelLabel="Back"
          tone={pending.kind === "grant" ? "primary" : "danger"}
          busy={busy}
          error={actionError}
          onConfirm={() => void confirm()}
          onClose={() => setPending(null)}
        >
          {pending.kind === "grant"
            ? `${PLAN_NAME[plan]} (${formatIdr(PLANS[plan].priceIdr)}, ${formatHours(PLANS[plan].quotaSec)}) for ${email.trim()}. Check that the payment has arrived.`
            : `${PLAN_NAME[pending.grant.plan]} for ${pending.grant.userEmail} stops right away and the unused time is lost. Existing notes stay available. This doesn't refund any money.`}
        </ConfirmDialog>
      )}
    </>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { EmailLogItem, EmailStatus, EmailType } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { formatStamp } from "@/lib/format";
import { PageHead } from "@/components/admin/AdminShell";
import { LoadMore, LoadingRow, TableCard, Td, Th } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/Card";
import { Field, Select } from "@/components/ui/Field";
import { EmailStatusPill } from "@/components/ui/StatusPill";

const TYPE_LABEL: Record<EmailType, string> = {
  LOGIN: "Login",
  RESULT_SUCCESS: "Result: success",
  RESULT_FAILURE: "Result: failure",
  TEST: "Test",
};

function shortId(id: string) {
  return id.length > 16 ? `${id.slice(0, 11)}…${id.slice(-4)}` : id;
}

export function EmailsView() {
  const [type, setType] = useState<EmailType | "">("");
  const [status, setStatus] = useState<EmailStatus | "">("");
  const [rows, setRows] = useState<EmailLogItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (t: EmailType | "", s: EmailStatus | "") => {
    setRows(null);
    setError(false);
    try {
      const page = await api.emailLogs({ type: t || null, status: s || null, limit: 25 });
      setRows(page.items);
      setCursor(page.nextCursor);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load(type, status);
  }, [type, status, load]);

  const more = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await api.emailLogs({ type: type || null, status: status || null, cursor, limit: 25 });
      setRows((r) => [...(r ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  const filtered = type !== "" || status !== "";

  return (
    <>
      <PageHead title="Email log">&quot;Sent&quot; means Resend accepted the message. It doesn&apos;t confirm inbox delivery.</PageHead>

      <div className="flex flex-wrap items-end gap-3">
        <Field id="etype" label="Type" labelClassName="text-[13px]">
          <Select id="etype" className="min-w-[180px]" value={type} onChange={(e) => setType(e.target.value as EmailType | "")}>
            <option value="">All types</option>
            {(Object.keys(TYPE_LABEL) as EmailType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="estatus" label="Status" labelClassName="text-[13px]">
          <Select id="estatus" className="min-w-[160px]" value={status} onChange={(e) => setStatus(e.target.value as EmailStatus | "")}>
            <option value="">All statuses</option>
            <option value="SENT">Sent</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </Select>
        </Field>
      </div>

      {error && <Alert>Couldn&apos;t load the email log. Refresh the page to try again.</Alert>}

      {rows === null && !error ? (
        <LoadingRow />
      ) : rows && rows.length === 0 ? (
        filtered ? (
          <EmptyState title="No emails match these filters">Try another type or status.</EmptyState>
        ) : (
          <EmptyState title="No emails yet">Login codes, result notifications and test emails will be listed here.</EmptyState>
        )
      ) : rows ? (
        <>
          <TableCard minWidth={820}>
            <thead>
              <tr>
                <Th>Status</Th>
                <Th>Type</Th>
                <Th>To</Th>
                <Th>Detail</Th>
                <Th>Sent at</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td>
                    <EmailStatusPill status={r.status} />
                  </Td>
                  <Td>{TYPE_LABEL[r.type]}</Td>
                  <Td>{r.toEmail}</Td>
                  <Td className={`font-mono text-[13px] ${r.status === "FAILED" ? "text-err-pill" : "text-muted-foreground"}`}>
                    {r.status === "FAILED" ? (r.errorMessage ?? "Unknown error") : r.providerMessageId ? <span title={r.providerMessageId}>{shortId(r.providerMessageId)}</span> : "—"}
                  </Td>
                  <Td className="whitespace-nowrap text-subtle">{formatStamp(r.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </TableCard>
          {cursor && <LoadMore onClick={() => void more()} loading={loadingMore} />}
        </>
      ) : null}
    </>
  );
}

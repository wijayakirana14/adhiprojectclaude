"use client";

import { useState } from "react";
import type { ActionItem } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { cx } from "@/components/ui/cx";

export function ActionItemsTab({ jobId, items, onChange }: { jobId: string; items: ActionItem[]; onChange: (items: ActionItem[]) => void }) {
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState<Set<string>>(new Set());

  if (items.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <h2 className="text-lg font-medium">No action items found</h2>
        <p className="max-w-[420px] text-base leading-[1.55] text-subtle">
          Nobody committed to a task in this recording. Check the summary for decisions.
        </p>
      </Card>
    );
  }

  const done = items.filter((i) => i.isDone).length;
  const sorted = [...items].sort((a, b) => a.position - b.position);

  const toggle = async (item: ActionItem) => {
    const next = !item.isDone;
    setSaveError(false);
    onChange(items.map((i) => (i.id === item.id ? { ...i, isDone: next } : i)));
    setSaving((s) => new Set(s).add(item.id));
    try {
      await api.setActionItem(jobId, item.id, next);
    } catch {
      // Roll back the optimistic change so the UI never lies about saved state.
      onChange(items.map((i) => (i.id === item.id ? { ...i, isDone: item.isDone } : i)));
      setSaveError(true);
    } finally {
      setSaving((s) => {
        const n = new Set(s);
        n.delete(item.id);
        return n;
      });
    }
  };

  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 text-sm sm:px-5">
        <span className="tabular-nums text-subtle" aria-live="polite">
          {done} of {items.length} done
        </span>
        {done === items.length && <span className="font-medium text-ok-ink">All done</span>}
      </div>
      {saveError && (
        <Alert className="mx-4 mt-3.5 sm:mx-5" icon={false}>
          Couldn&apos;t save that change. Check your connection and try again.
        </Alert>
      )}
      <ul className="flex flex-col px-2 pb-3 pt-2 sm:px-3">
        {sorted.map((it) => (
          <li key={it.id} className="border-b border-line-soft last:border-b-0">
            <label
              htmlFor={`ai-${it.id}`}
              className="flex cursor-pointer items-start gap-3.5 rounded-[8px] px-2 py-3.5 transition-colors hover:bg-field-sky/30"
            >
              <input
                type="checkbox"
                id={`ai-${it.id}`}
                checked={it.isDone}
                disabled={saving.has(it.id)}
                onChange={() => void toggle(it)}
                className="m-check mt-0.5 flex-none"
              />
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className={cx("text-base leading-[1.45] transition-colors duration-150", it.isDone ? "text-subtle line-through" : "text-ink")}>
                  {it.text}
                </span>
                {(it.assignee || it.dueText) && (
                  <span className="flex flex-wrap gap-2 text-[13px] text-muted">
                    {it.assignee && <span className="rounded-md bg-chip px-2 py-0.5">{it.assignee}</span>}
                    {it.dueText && <span className="rounded-md bg-chip px-2 py-0.5">Due: {it.dueText}</span>}
                  </span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Card>
  );
}

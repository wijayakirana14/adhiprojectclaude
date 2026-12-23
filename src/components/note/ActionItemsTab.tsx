"use client";

import { useState } from "react";
import { CalendarDays, ListChecks, User } from "lucide-react";
import type { ActionItem } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { checklistText, type DocumentHeader, type TaskLabels } from "@/lib/minutes";
import { actionItemsDocx } from "@/lib/note-docx";
import { actionItemsToText, textBlob } from "@/lib/note-export";
import { Alert } from "@/components/ui/Alert";
import { CopyButton } from "./CopyButton";
import { DownloadButton } from "./DownloadButton";

export function ActionItemsTab({
  jobId,
  title,
  items,
  onChange,
  rows,
  labels,
}: {
  jobId: string;
  title: string;
  items: ActionItem[];
  onChange: (items: ActionItem[]) => void;
  rows: DocumentHeader["rows"];
  labels: TaskLabels;
}) {
  const { t } = useLocale();
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState<Set<string>>(new Set());

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col items-center px-5 py-20 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
          <ListChecks className="size-5" aria-hidden />
        </span>
        <h2 className="mt-3 text-[15px] font-semibold text-ink">{t.actions.emptyTitle}</h2>
        <p className="mt-1 max-w-[340px] text-sm leading-relaxed text-muted-foreground">{t.actions.empty}</p>
      </div>
    );
  }

  const done = items.filter((i) => i.isDone).length;
  const percent = Math.round((done / items.length) * 100);
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const header: DocumentHeader = { heading: t.actions.title, title, rows };
  const text = checklistText(header, actionItemsToText(items, { assignee: t.actions.assignee, due: t.actions.due }));
  const progress = fill(t.actions.progressLabel, { done, total: items.length });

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
    <div className="mx-auto w-full max-w-[760px] px-5 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t.actions.title}</h2>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={text} label={t.actions.copy} />
          <DownloadButton
            title={title}
            section={t.note.actionItems}
            label={t.common.download}
            formats={[
              { ext: "docx", label: t.common.formatWord, create: () => actionItemsDocx(header, { heading: "", items, labels }) },
              { ext: "txt", label: t.common.formatText, create: () => textBlob(text) },
            ]}
          />
        </div>
      </div>
      <p className="tabular mt-3 text-[12px] text-muted-foreground" aria-live="polite">
        {progress}
      </p>

      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={progress}
        className="mt-2 h-1 w-full overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>

      {saveError && (
        <Alert className="mt-4" icon={false}>
          {t.actions.saveError}
        </Alert>
      )}

      <ul className="mt-4 flex flex-col gap-0.5">
        {sorted.map((item) => (
          <li key={item.id}>
            <label
              htmlFor={`ai-${item.id}`}
              className={cn(
                "group flex min-h-[52px] cursor-pointer items-start gap-3 rounded-md px-3 py-3 transition-colors duration-150 hover:bg-muted/60",
                saving.has(item.id) && "opacity-70",
              )}
            >
              <input
                type="checkbox"
                id={`ai-${item.id}`}
                checked={item.isDone}
                disabled={saving.has(item.id)}
                onChange={() => void toggle(item)}
                className="m-check mt-0.5 shrink-0"
              />

              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-[14.5px] leading-6 text-foreground transition-[color,opacity] duration-200",
                    item.isDone && "text-muted-foreground line-through opacity-60",
                  )}
                >
                  {item.text}
                </span>

                {(item.assignee || item.dueText) && (
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {item.assignee && (
                      <span
                        className="inline-flex items-center gap-1 rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground"
                        title={`${t.actions.assignee}: ${item.assignee}`}
                      >
                        <User className="size-3" aria-hidden />
                        <span className="sr-only">{t.actions.assignee}: </span>
                        {item.assignee}
                      </span>
                    )}
                    {item.dueText && (
                      <span
                        className="inline-flex items-center gap-1 rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground"
                        title={`${t.actions.due}: ${item.dueText}`}
                      >
                        <CalendarDays className="size-3" aria-hidden />
                        <span className="sr-only">{t.actions.due}: </span>
                        {item.dueText}
                      </span>
                    )}
                  </span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>

      {done === items.length && <p className="mt-5 text-center text-[12px] font-medium text-success">{t.actions.allDone}</p>}
    </div>
  );
}

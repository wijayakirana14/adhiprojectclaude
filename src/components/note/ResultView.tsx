"use client";

import { useEffect, useRef, useState } from "react";
import { FileAudio, ListChecks } from "lucide-react";
import type { ActionItem, JobDetail } from "@/shared/contracts/api";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import type { DocumentHeader, TaskLabels } from "@/lib/minutes";
import { TranscriptTab } from "./TranscriptTab";
import { SummaryTab } from "./SummaryTab";
import { MindMapTab } from "./MindMapTab";
import { ActionItemsTab } from "./ActionItemsTab";

const KEYS = ["summary", "transcript", "mindmap", "actions"] as const;
type TabKey = (typeof KEYS)[number];

export function ResultView({ detail }: { detail: JobDetail }) {
  const { job, result } = detail;
  const { t, formatDate, formatDuration } = useLocale();
  const [tab, setTab] = useState<TabKey>("summary");
  const [items, setItems] = useState<ActionItem[]>(detail.actionItems);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Deep-linkable tabs via the URL hash (#transcript, #mindmap…).
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash.slice(1);
      if ((KEYS as readonly string[]).includes(h)) setTab(h as TabKey);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const select = (k: TabKey, focus = false) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
    if (focus) tabRefs.current[k]?.focus();
  };

  const open = items.filter((i) => !i.isDone).length;
  const duration = formatDuration(job.audioDurationSec);

  // The app knows when the recording was uploaded, not when the meeting took place.
  const rows: DocumentHeader["rows"] = [[t.minutes.date, formatDate(job.createdAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })]];
  if (duration) rows.push([t.minutes.duration, duration]);
  const summaryRows: DocumentHeader["rows"] = result.participants.length ? [...rows, [t.minutes.participants, result.participants.join(", ")]] : rows;
  const labels: TaskLabels = {
    number: t.minutes.number,
    task: t.minutes.task,
    assignee: t.actions.assignee,
    due: t.actions.due,
    status: t.minutes.status,
    done: t.minutes.statusDone,
    open: t.minutes.statusOpen,
    none: t.actions.emptyTitle,
  };

  const tabs: Array<{ key: TabKey; label: string; badge?: number }> = [
    { key: "summary", label: t.note.summary },
    { key: "transcript", label: t.note.transcript },
    { key: "mindmap", label: t.note.mindMap },
    { key: "actions", label: t.note.actionItems, badge: open },
  ];

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:min-h-dvh">
      <div className="border-b border-border bg-background">
        <div className="px-4 pt-3 sm:px-6">
          <h1 className="px-1 py-1 text-[17px] font-semibold tracking-[-0.01em] text-ink [overflow-wrap:anywhere] sm:text-[19px]">{job.title}</h1>
          <p suppressHydrationWarning className="tabular mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 text-[12px] text-muted-foreground">
            <span className="whitespace-nowrap">{formatDate(job.createdAt, { day: "numeric", month: "short", year: "numeric" })}</span>
            {duration && (
              <>
                <span aria-hidden className="text-border">·</span>
                <span className="whitespace-nowrap">{fill(t.note.recording, { duration })}</span>
              </>
            )}
            {open > 0 && (
              <>
                <span aria-hidden className="text-border">·</span>
                <span className="flex items-center gap-1">
                  <ListChecks className="size-3" aria-hidden />
                  {fill(t.note.openActions, { count: open })}
                </span>
              </>
            )}
            <span aria-hidden className="hidden text-border sm:inline">·</span>
            <span className="hidden min-w-0 items-center gap-1 sm:flex">
              <FileAudio className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{job.originalFilename}</span>
            </span>
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.note.sectionLabel}
          className="mt-2 flex gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
          onKeyDown={(e) => {
            const i = KEYS.indexOf(tab);
            const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? KEYS.length - 1 : null;
            if (n === null) return;
            e.preventDefault();
            select(KEYS[(n + KEYS.length) % KEYS.length]!, true);
          }}
        >
          {tabs.map((tb) => {
            const selected = tab === tb.key;
            return (
              <button
                key={tb.key}
                ref={(el) => {
                  tabRefs.current[tb.key] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tb.key}`}
                aria-selected={selected}
                aria-controls={`panel-${tb.key}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tb.key)}
                className={cn(
                  "relative flex h-11 shrink-0 items-center gap-1.5 px-3 text-[13px] transition-colors duration-150",
                  selected ? "font-semibold text-primary" : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {tb.label}
                {typeof tb.badge === "number" && tb.badge > 0 && (
                  <span className={cn("tabular rounded px-1 text-[11px] leading-4", selected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                    {tb.badge}
                  </span>
                )}
                {selected && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-accent" />}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="panel-in flex-1" key={tab}>
        {tab === "summary" && <SummaryTab title={job.title} markdown={result.summaryMarkdown ?? ""} items={items} rows={summaryRows} labels={labels} />}
        {tab === "transcript" && <TranscriptTab title={job.title} text={result.transcript ?? ""} starts={result.transcriptStarts} rows={rows} />}
        {tab === "mindmap" && <MindMapTab title={job.title} markdown={result.mindMapMarkdown ?? ""} />}
        {tab === "actions" && <ActionItemsTab jobId={job.id} title={job.title} items={items} onChange={setItems} rows={rows} labels={labels} />}
      </div>
    </div>
  );
}

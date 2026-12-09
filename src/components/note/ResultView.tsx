"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ActionItem, JobDetail } from "@/shared/contracts/api";
import { formatDate, formatMinutes } from "@/lib/format";
import { StatusPill } from "@/components/ui/StatusPill";
import { cx } from "@/components/ui/cx";
import { TranscriptTab } from "./TranscriptTab";
import { SummaryTab } from "./SummaryTab";
import { MindMapTab } from "./MindMapTab";
import { ActionItemsTab } from "./ActionItemsTab";

const TABS = [
  { key: "transcript", label: "Transcript" },
  { key: "summary", label: "Summary" },
  { key: "mindmap", label: "Mind map" },
  { key: "actions", label: "Action items" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export function ResultView({ detail }: { detail: JobDetail }) {
  const { job, result } = detail;
  const [tab, setTab] = useState<TabKey>("summary");
  const [items, setItems] = useState<ActionItem[]>(detail.actionItems);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Deep-linkable tabs via the URL hash (#transcript, #mindmap…).
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as TabKey);
  }, []);

  const select = (k: TabKey, focus = false) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
    if (focus) tabRefs.current[k]?.focus();
  };

  // One ink pill slides to the selected tab (motion.md, tabs on software).
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[tab];
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tab, items]);

  const doneCount = items.filter((i) => i.isDone).length;
  const minutes = formatMinutes(job.audioDurationSec);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5 motion-safe:animate-enter">
        <h1 className="font-display text-[26px] font-medium [overflow-wrap:anywhere] sm:text-[32px]">{job.title}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-subtle">
          <StatusPill status="completed" />
          <span>{formatDate(job.createdAt)}</span>
          {minutes && (
            <>
              <span aria-hidden="true">·</span>
              <span>{minutes} recording</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="max-w-full truncate">{job.originalFilename}</span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Note outputs"
        className="relative flex w-full max-w-full gap-1 self-start overflow-x-auto rounded-[12px] border border-line bg-surface-2 p-1 [scrollbar-width:none] sm:w-auto"
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.key === tab);
          const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
          if (n === null) return;
          e.preventDefault();
          select(TABS[(n + TABS.length) % TABS.length]!.key, true);
        }}
      >
        {pill && (
          <span
            aria-hidden="true"
            className="absolute bottom-1 top-1 left-0 rounded-[8px] bg-ink transition-[transform,width] duration-[240ms] ease-[cubic-bezier(.65,0,.35,1)]"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
        )}
        {TABS.map((t) => {
          const selected = tab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={selected}
              aria-controls={`panel-${t.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(t.key)}
              className={cx(
                "relative z-10 min-h-10 cursor-pointer whitespace-nowrap rounded-[8px] px-4 text-[15px] font-medium transition-colors duration-150",
                selected ? "text-canvas" : "text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.key === "actions" && items.length > 0 && (
                <span className="tabular-nums">
                  {" "}
                  {doneCount}/{items.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "transcript" && <TranscriptTab text={result.transcript ?? ""} />}
        {tab === "summary" && <SummaryTab markdown={result.summaryMarkdown ?? ""} />}
        {tab === "mindmap" && <MindMapTab markdown={result.mindMapMarkdown ?? ""} />}
        {tab === "actions" && <ActionItemsTab jobId={job.id} items={items} onChange={setItems} />}
      </div>
    </div>
  );
}

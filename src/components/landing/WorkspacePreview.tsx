"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AudioLines, CalendarDays, Check, Search, Sparkles, User } from "lucide-react";
import { fill, useLocale } from "@/lib/i18n/locale-provider";

type TabKey = "summary" | "transcript" | "mindmap" | "actions";

function Highlight({ text, word }: { text: string; word: string }) {
  const parts = text.split(new RegExp(`(${word})`, "i"));
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}
    </>
  );
}

function Sidebar() {
  const { t } = useLocale();
  const p = t.landing.preview;
  return (
    <aside className="hidden w-[186px] shrink-0 flex-col border-r border-border bg-sidebar p-3 md:flex">
      <div className="flex items-center gap-1.5 px-1 pb-3 text-[11.5px] font-semibold text-ink">
        <span className="grid size-5 place-items-center rounded-[5px] bg-primary text-primary-foreground">
          <AudioLines className="size-3" aria-hidden />
        </span>
        RecordCraft
      </div>
      <div className="mt-1 flex h-7 items-center justify-center rounded-md bg-primary text-[11px] font-medium text-primary-foreground">{p.newNote}</div>
      <p className="mt-4 px-1 pb-1 text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">{p.notes}</p>
      <ul className="space-y-0.5">
        {p.list.map(([title, meta], i) => (
          <li
            key={title}
            className={i === 0 ? "rounded-md border border-border bg-surface px-2 py-1.5 shadow-[0_1px_2px_rgba(22,60,58,0.06)]" : "rounded-md px-2 py-1.5"}
          >
            <div className="flex items-center gap-1">
              <span className="truncate text-[11px] font-medium text-ink">{title}</span>
              {i === 2 && (
                <span className="ml-auto shrink-0 rounded-full border border-processing/30 bg-processing/10 px-1 text-[8.5px] text-processing-ink">{p.processing}</span>
              )}
            </div>
            <span className="tabular block text-[9.5px] text-muted-foreground">{meta}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-2">
        <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-[8.5px] font-semibold uppercase text-primary">A</span>
        <span className="truncate text-[9.5px] text-muted-foreground">andi@studio.id</span>
      </div>
    </aside>
  );
}

function Summary() {
  const p = useLocale().t.landing.preview;
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-accent/25 bg-accent-soft/70 p-3">
        <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.07em] text-accent">
          <Sparkles className="size-3" aria-hidden /> {p.overview}
        </p>
        <p className="mt-1.5 text-[11.5px] leading-[1.65] text-ink">{p.overviewText}</p>
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">{p.keyPoints}</p>
        <ul className="mt-1.5 space-y-1">
          {p.points.map((pt) => (
            <li key={pt} className="flex gap-1.5 text-[11px] leading-[1.6]">
              <span aria-hidden className="mt-[6px] size-1 shrink-0 rounded-full bg-accent" />
              {pt}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-lg border border-border p-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">{p.decisions}</p>
        <ul className="mt-1 space-y-0.5">
          {p.decisionList.map((d) => (
            <li key={d} className="flex items-center gap-1.5 text-[11px]">
              <Check className="size-3 text-success" strokeWidth={3} aria-hidden />
              {d}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Transcript() {
  const p = useLocale().t.landing.preview;
  return (
    <div>
      <div className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-[10px] text-muted-foreground">
        <Search className="size-3" aria-hidden />
        {p.transcriptHit}
        <span className="tabular ml-auto text-[9px]">1 / 2</span>
      </div>
      <div className="mt-2 space-y-1">
        {p.transcript.map((line, i) => (
          <p
            key={i}
            className={
              i === 0
                ? "rounded-md border-l-2 border-accent bg-accent-soft/50 px-2 py-1.5 text-[11px] leading-[1.6] text-ink/90"
                : "rounded-md border-l-2 border-transparent px-2 py-1.5 text-[11px] leading-[1.6] text-ink/90"
            }
          >
            <Highlight text={line} word={p.transcriptHit} />
          </p>
        ))}
      </div>
    </div>
  );
}

function MindMap() {
  const p = useLocale().t.landing.preview;
  return (
    <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border bg-sidebar/40 p-3">
      <div className="flex items-center">
        <div className="rounded-md border border-accent/30 bg-accent-soft px-2.5 py-1.5 text-[10.5px] font-semibold text-ink">{p.mapRoot}</div>
        <div className="relative ml-4 flex flex-col gap-2">
          <span aria-hidden className="absolute -left-4 top-1/2 h-px w-4 bg-border" />
          <span aria-hidden className="absolute left-0 top-[14px] bottom-[14px] w-px bg-border" />
          {p.mapBranches.map(([label, ...children]) => (
            <div key={label} className="relative flex items-center">
              <span aria-hidden className="absolute -left-4 top-1/2 h-px w-4 bg-border" />
              <div className="rounded-md border border-border bg-surface px-2 py-1 text-[10px] text-ink">{label}</div>
              <div className="relative ml-4 flex flex-col gap-1">
                <span aria-hidden className="absolute -left-4 top-1/2 h-px w-4 bg-border" />
                {children.length > 1 && <span aria-hidden className="absolute left-0 top-[9px] bottom-[9px] w-px bg-border" />}
                {children.map((c) => (
                  <div key={c} className="relative flex items-center">
                    <span aria-hidden className="absolute -left-4 top-1/2 h-px w-4 bg-border" />
                    <div className="rounded border border-border bg-surface px-1.5 py-0.5 text-[9.5px] text-muted-foreground">{c}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Actions() {
  const p = useLocale().t.landing.preview;
  const [done, setDone] = useState<boolean[]>([true, false, false]);
  const count = done.filter(Boolean).length;
  const percent = Math.round((count / done.length) * 100);

  return (
    <div>
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-[0.07em]">{p.actionsTitle}</span>
        <span className="tabular">{fill(p.actionsProgress, { done: count, total: done.length })}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
      <ul className="mt-2 space-y-0.5">
        {p.actionList.map(([task, owner, due], i) => (
          <li key={task}>
            <label className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-muted/60">
              <input
                type="checkbox"
                checked={done[i] ?? false}
                onChange={() => setDone((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                aria-label={task}
                className="m-check mt-0.5 size-3.5! shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className={done[i] ? "block text-[11px] leading-[1.5] text-muted-foreground line-through" : "block text-[11px] leading-[1.5] text-ink"}>{task}</span>
                <span className="mt-1 flex gap-1">
                  {owner && (
                    <span className="inline-flex items-center gap-0.5 rounded border border-border px-1 py-px text-[9px] text-muted-foreground">
                      <User className="size-2.5" aria-hidden /> {owner}
                    </span>
                  )}
                  {due && (
                    <span className="tabular inline-flex items-center gap-0.5 rounded border border-border px-1 py-px text-[9px] text-muted-foreground">
                      <CalendarDays className="size-2.5" aria-hidden /> {due}
                    </span>
                  )}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A live miniature of the note view, used in the hero. */
export function WorkspacePreview({ className }: { className?: string }) {
  const { t } = useLocale();
  const p = t.landing.preview;
  const [tab, setTab] = useState<TabKey>("summary");
  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "summary", label: t.note.summary },
    { key: "transcript", label: t.note.transcript },
    { key: "mindmap", label: t.note.mindMap },
    { key: "actions", label: t.note.actionItems },
  ];

  return (
    <div className={`overflow-hidden rounded-[14px] border border-border bg-surface text-foreground shadow-[0_30px_70px_-50px_rgba(22,60,58,0.55)] ${className ?? ""}`}>
      <div className="flex h-full">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold leading-tight text-ink">{p.noteTitle}</p>
              <p className="tabular text-[9.5px] text-muted-foreground">{p.noteMeta}</p>
            </div>
            <span className="tabular inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-1.5 py-0.5 text-[9px] text-success">
              <span className="size-1 rounded-full bg-success" /> {p.ready}
            </span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto border-b border-border px-3.5 [scrollbar-width:none]">
            {tabs.map((tb) => (
              <button
                key={tb.key}
                type="button"
                onClick={() => setTab(tb.key)}
                aria-pressed={tab === tb.key}
                className={
                  tab === tb.key
                    ? "relative shrink-0 py-2 text-[10.5px] font-semibold text-primary"
                    : "relative shrink-0 py-2 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {tb.label}
                {tb.key === "actions" && <span className="tabular ml-1 rounded bg-accent/15 px-1 text-[8.5px] text-accent">2</span>}
                {tab === tb.key && <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-accent" />}
              </button>
            ))}
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden px-3.5 py-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="h-full"
              >
                {tab === "summary" && <Summary />}
                {tab === "transcript" && <Transcript />}
                {tab === "mindmap" && <MindMap />}
                {tab === "actions" && <Actions />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Small floating card used beside the device. */
export function FloatCard({ label, title, meta, icon }: { label: string; title: string; meta: string; icon: React.ReactNode }) {
  return (
    <div className="w-[214px] rounded-xl border border-white/10 bg-deep p-3 text-deep-ink shadow-[0_24px_50px_-24px_rgba(0,0,0,0.5)]">
      <div className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.08em] text-deep-muted">
        {icon}
        {label}
      </div>
      <p className="mt-1.5 text-[12px] font-medium leading-snug">{title}</p>
      <p className="tabular mt-0.5 text-[10px] text-deep-muted">{meta}</p>
    </div>
  );
}

export function DeviceFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[22px] bg-gradient-to-b from-[#1b2422] to-[#0a1413] p-[9px] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_60px_120px_-60px_rgba(16,48,47,0.75),0_24px_48px_-36px_rgba(16,48,47,0.6)]">
      <div className="overflow-hidden rounded-[14px] bg-surface">{children}</div>
    </div>
  );
}

"use client";

import { useRef } from "react";
import {
  AudioLines,
  BellRing,
  CalendarDays,
  Check,
  Copy,
  FileAudio,
  FileText,
  ListChecks,
  Lock,
  Minus,
  Network,
  Plus,
  Search,
  Sparkles,
  User,
  Mail,
} from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { Reveal, ScrollGrowLine } from "./Motion";

/* ------------------------------ Product ------------------------------ */

export function Product() {
  const { t } = useLocale();
  const p = t.landing.product;
  const icons = [FileText, Sparkles, Network, ListChecks];
  const [before, after] = p.titleB.split("{work}");

  return (
    <section id="product" className="scroll-mt-24 py-24 sm:py-32">
      <div className="wrap grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow">{p.eyebrow}</p>
          <h2 className="display-2 mt-5 text-balance text-ink">
            {p.titleA}
            <br />
            {before}
            <span className="gold">{p.goldWord}</span>
            {after}
          </h2>
          <p className="mt-6 max-w-[420px] text-[15px] leading-[1.7] text-muted-foreground">{p.p1}</p>
          <p className="mt-4 max-w-[420px] text-[15px] leading-[1.7] text-muted-foreground">{p.p2}</p>
        </Reveal>

        <Reveal delay={0.08}>
          <ul>
            {p.items.map(([title, text], i) => {
              const Icon = icons[i] ?? FileText;
              return (
                <li key={title} className="group">
                  <div className="flex items-start gap-4 border-t border-border py-6 transition-colors sm:gap-6">
                    <span className="tabular mt-1 text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-surface text-accent transition-colors group-hover:border-accent/40">
                      <Icon className="size-4" strokeWidth={1.6} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</h3>
                      <p className="mt-1 max-w-[380px] text-[14px] leading-[1.6] text-muted-foreground">{text}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------ Features ------------------------------ */

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 92%", "start 40%"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [36, 16]);

  return (
    <motion.div
      ref={ref}
      style={reduced ? undefined : { scale, borderRadius: radius }}
      className={`relative min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-[0_24px_60px_-46px_rgba(22,60,58,0.5)] sm:p-7 ${className ?? ""}`}
    >
      {children}
    </motion.div>
  );
}

function TranscriptArt() {
  const f = useLocale().t.landing.features;
  const word = f.transcriptHit;
  return (
    <Panel>
      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-md border border-border px-2.5 py-2 text-[12px] text-muted-foreground">
          <Search className="size-3.5" aria-hidden />
          {word}
          <span className="tabular ml-auto text-[11px]">{f.results}</span>
        </div>
        <span className="inline-flex h-[34px] items-center gap-1.5 rounded-md border border-border px-2.5 text-[12px] text-muted-foreground">
          <Copy className="size-3.5" aria-hidden /> {f.copy}
        </span>
      </div>
      <div className="mt-3 space-y-1">
        {f.transcript.map((line, i) => (
          <p
            key={i}
            className={`rounded-lg border-l-2 px-3 py-2.5 text-[13px] leading-[1.65] text-ink/90 ${i === 0 ? "border-accent bg-accent-soft/60" : "border-transparent"}`}
          >
            {line.split(new RegExp(`(${word})`, "i")).map((part, j) => (j % 2 === 1 ? <mark key={j}>{part}</mark> : <span key={j}>{part}</span>))}
          </p>
        ))}
      </div>
    </Panel>
  );
}

function SummaryArt() {
  const p = useLocale().t.landing.preview;
  return (
    <Panel>
      <div className="rounded-xl border border-accent/25 bg-accent-soft/70 p-4">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
          <Sparkles className="size-3" aria-hidden /> {p.overview}
        </p>
        <p className="mt-2 text-[13px] leading-[1.7] text-ink">{p.overviewText}</p>
      </div>
      <div className="mt-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{p.keyPoints}</p>
        <ul className="mt-2 space-y-1.5">
          {p.points.map((pt) => (
            <li key={pt} className="flex gap-2 text-[12.5px] leading-[1.6] text-foreground">
              <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-accent" />
              {pt}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 rounded-lg border border-border p-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{p.decisions}</p>
        <ul className="mt-1.5 space-y-1">
          {p.decisionList.map((d) => (
            <li key={d} className="flex items-center gap-2 text-[12.5px] text-foreground">
              <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden />
              {d}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function Node({ label, root }: { label: string; root?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] ${
        root ? "border-accent/35 bg-accent-soft font-semibold text-ink" : "border-border bg-surface text-foreground/90"
      }`}
    >
      {label}
      <span className="grid size-4 place-items-center rounded border border-border text-muted-foreground">
        <Minus className="size-2.5" aria-hidden />
      </span>
    </span>
  );
}

function MindMapArt() {
  const { t } = useLocale();
  const p = t.landing.preview;
  return (
    <Panel className="bg-gradient-to-b from-surface to-sidebar/60">
      <div className="flex items-start justify-center overflow-x-auto py-4">
        <div className="flex items-center">
          <Node label={p.mapRoot} root />
          <div className="relative ml-6 flex flex-col gap-2.5">
            <span aria-hidden className="absolute -left-6 top-1/2 h-px w-6 bg-border" />
            <span aria-hidden className="absolute left-0 top-[18px] bottom-[18px] w-px bg-border" />
            {p.mapBranches.slice(0, 2).map(([label, ...kids]) => (
              <div key={label} className="relative flex items-center">
                <span aria-hidden className="absolute -left-6 top-1/2 h-px w-6 bg-border" />
                <Node label={label ?? ""} />
                <div className="relative ml-6 flex flex-col gap-1.5">
                  <span aria-hidden className="absolute -left-6 top-1/2 h-px w-6 bg-border" />
                  <span aria-hidden className="absolute left-0 top-[14px] bottom-[14px] w-px bg-border" />
                  {kids.map((k) => (
                    <div key={k} className="relative flex items-center">
                      <span aria-hidden className="absolute -left-6 top-1/2 h-px w-6 bg-border" />
                      <Node label={k} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Minus className="size-3" aria-hidden /> {t.landing.features.openBranch}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5">
          <Minus className="size-3" aria-hidden /> 100%
          <Plus className="size-3" aria-hidden />
        </span>
      </div>
    </Panel>
  );
}

function ActionsArt() {
  const p = useLocale().t.landing.preview;
  const done = [true, false, false];
  return (
    <Panel>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-[0.08em]">{p.actionsTitle}</span>
        <span className="tabular">{p.actionsProgress.replace("{done}", "1").replace("{total}", "3")}</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
        <div className="h-full w-1/3 rounded-full bg-accent" />
      </div>
      <ul className="mt-3 space-y-1">
        {p.actionList.map(([task, owner, due], i) => (
          <li key={task} className="flex items-start gap-2.5 rounded-lg border border-transparent px-2 py-2.5 transition-colors hover:border-border">
            <span
              className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px] ${
                done[i] ? "border-primary bg-primary text-primary-foreground" : "border-border"
              }`}
            >
              {done[i] && <Check className="size-2.5" strokeWidth={4} aria-hidden />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[12.5px] leading-[1.55] ${done[i] ? "text-muted-foreground line-through" : "text-ink"}`}>{task}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                {owner && (
                  <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    <User className="size-2.5" aria-hidden /> {owner}
                  </span>
                )}
                {due && (
                  <span className="tabular inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    <CalendarDays className="size-2.5" aria-hidden /> {due}
                  </span>
                )}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Features() {
  const { t } = useLocale();
  const f = t.landing.features;
  const arts = [<TranscriptArt key="t" />, <SummaryArt key="s" />, <MindMapArt key="m" />, <ActionsArt key="a" />];

  return (
    <section id="features" className="scroll-mt-24 py-8">
      <div className="wrap">
        <Reveal>
          <div className="flex flex-col gap-5 border-t border-border pt-10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">{f.eyebrow}</p>
              <h2 className="display-2 mt-4 max-w-[620px] text-balance text-ink">{f.title}</h2>
            </div>
            <p className="max-w-[300px] text-[14px] leading-[1.65] text-muted-foreground">{f.aside}</p>
          </div>
        </Reveal>

        <div className="mt-4">
          {f.list.map((item, i) => (
            <Reveal key={item.title} delay={0.05}>
              <article className="grid items-center gap-8 border-t border-border py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
                <div className={`min-w-0 ${i % 2 === 1 ? "lg:order-2" : ""}`}>
                  <p className="tabular text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="display-3 mt-3 text-ink">{item.title}</h3>
                  <p className="mt-3 max-w-[430px] text-[15px] leading-[1.7] text-ink/80">{item.lead}</p>
                  <p className="mt-3 max-w-[430px] text-[14px] leading-[1.7] text-muted-foreground">{item.body}</p>
                  <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                        <Check className="size-3.5 text-accent" strokeWidth={3} aria-hidden />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`min-w-0 ${i % 2 === 1 ? "lg:order-1" : ""}`}>{arts[i]}</div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Workflow ------------------------------ */

export function Workflow() {
  const { t } = useLocale();
  const w = t.landing.workflow;
  const icons = [FileAudio, AudioLines, Sparkles, BellRing];

  return (
    <section id="workflow" className="scroll-mt-24 border-t border-border py-24 sm:py-32">
      <div className="wrap grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <p className="eyebrow">{w.eyebrow}</p>
            <h2 className="display-2 mt-4 max-w-[400px] text-balance text-ink">{w.title}</h2>
            <p className="mt-5 max-w-[360px] text-[14px] leading-[1.7] text-muted-foreground">{w.body}</p>
            <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[12px] text-muted-foreground">
              <span className="relative flex size-1.5">
                <span className="pulse-dot absolute inline-flex size-1.5 rounded-full bg-accent" />
              </span>
              {w.badge}
            </div>
          </Reveal>
        </div>

        <ol className="relative">
          <span aria-hidden className="absolute bottom-2 left-[15px] top-2 w-px bg-border" />
          <ScrollGrowLine className="absolute bottom-2 left-[15px] top-2 z-[1] w-px bg-accent" />
          {w.steps.map(([title, text, meta], i) => {
            const Icon = icons[i] ?? FileAudio;
            return (
              <Reveal key={title} delay={i * 0.06}>
                <li className="relative flex gap-5 pb-12">
                  <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-border bg-surface text-accent">
                    <Icon className="size-3.5" strokeWidth={1.7} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-3">
                      <span className="tabular text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="text-[18px] font-medium tracking-[-0.015em] text-ink">{title}</h3>
                    </div>
                    <p className="mt-2 max-w-[430px] text-[14px] leading-[1.7] text-muted-foreground">{text}</p>
                    <p className="mt-2 text-[11px] uppercase tracking-[0.08em] text-accent/90">{meta}</p>
                  </div>
                </li>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------ FAQ ------------------------------ */

export function Faq() {
  const { t } = useLocale();
  const f = t.landing.faq;
  const icons = [AudioLines, Mail, Lock];

  return (
    <section id="faq" className="scroll-mt-24 border-t border-border py-24">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">{f.eyebrow}</p>
          <h2 className="display-2 mt-4 max-w-[560px] text-balance text-ink">{f.title}</h2>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {f.items.map(([title, text], i) => {
            const Icon = icons[i] ?? AudioLines;
            return (
              <Reveal key={title} delay={i * 0.07}>
                <article className="h-full rounded-xl border border-border bg-surface p-5">
                  <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
                    <Icon className="size-4" strokeWidth={1.7} aria-hidden />
                  </span>
                  <h3 className="mt-4 text-[16px] font-medium text-ink">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-[1.65] text-muted-foreground">{text}</p>
                  <p className="mt-5 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">{f.tag}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

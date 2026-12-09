"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";

const TABS = ["Transcript", "Summary", "Mind map", "Action items"] as const;
type Tab = (typeof TABS)[number];

const ITEMS = [
  { text: "Share the offline beta scope with support", who: null, due: null },
  { text: "Draft the migration plan for local data", who: "Sekar", due: "Friday" },
  { text: "Send the final sync schema to Sekar", who: "Sync team", due: "Wednesday" },
  { text: "Propose monthly usage totals for finance", who: "Bima", due: "next sync" },
];

/** Software shows its own UI as live HTML in one app-frame (sections.md). Tabs: click only,
 *  one ink pill slides to the clicked tab; every panel one fixed height. */
export function OutputsDemo() {
  const [tab, setTab] = useState<Tab>("Summary");
  const [done, setDone] = useState<boolean[]>([true, false, false, false]);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[tab];
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tab]);

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-pop">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-[17px] font-medium">Q3 roadmap sync</span>
          <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[13px] font-medium text-ok-ink">Completed</span>
        </div>
        <span className="text-[13px] text-subtle">42 min recording</span>
      </div>

      <div className="overflow-x-auto px-3 pt-3 [scrollbar-width:none]">
        <div role="tablist" aria-label="Outputs preview" className="relative inline-flex gap-1 rounded-[10px] bg-chip p-1">
          {pill && (
            <span
              aria-hidden="true"
              className="absolute bottom-1 top-1 rounded-[8px] bg-ink transition-[transform,width] duration-[240ms] ease-[cubic-bezier(.65,0,.35,1)]"
              style={{ width: pill.w, transform: `translateX(${pill.x - 4}px)`, left: 4 }}
            />
          )}
          {TABS.map((t) => (
            <button
              key={t}
              ref={(el) => {
                refs.current[t] = el;
              }}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cx(
                "relative z-10 min-h-10 cursor-pointer whitespace-nowrap rounded-[8px] px-4 text-[15px] font-medium transition-colors duration-150",
                tab === t ? "text-canvas" : "text-muted hover:text-ink",
              )}
            >
              {t}
              {t === "Action items" && <span className="tabular-nums"> {done.filter(Boolean).length}/{ITEMS.length}</span>}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" aria-label={tab} className="h-[380px] overflow-hidden px-5 py-5 sm:h-[330px] sm:px-7">
        {tab === "Transcript" && (
          <div className="flex flex-col gap-3 text-[16px] leading-[1.7] text-ink-2">
            <p>Okay, let&apos;s get started. The goal today is to lock the Q3 roadmap so engineering can plan the next two sprints.</p>
            <p>On offline mode, the sync engine is in good shape, but conflict handling still needs work. I&apos;d rather ship it as a beta to a small group.</p>
            <p className="text-subtle">Sure, Friday works. I&apos;ll need the final schema from the sync team by Wednesday, though.</p>
          </div>
        )}
        {tab === "Summary" && (
          <div className="grid gap-6 text-[16px] leading-[1.6] sm:grid-cols-2">
            <div>
              <h4 className="text-[17px] font-medium">Overview</h4>
              <p className="mt-2 text-ink-2">
                Offline mode ships as a limited beta, billing work stays on usage data, and the analytics revamp moves to next quarter.
              </p>
              <h4 className="mt-5 text-[17px] font-medium">Key points</h4>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-ink-2 marker:text-faint">
                <li>Conflict handling is the open risk</li>
                <li>Finance wants monthly usage totals</li>
              </ul>
            </div>
            <div>
              <h4 className="text-[17px] font-medium">Decisions</h4>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-ink-2 marker:text-faint">
                <li>Beta to a small group first</li>
                <li>No billing features this quarter</li>
                <li>Analytics revamp moves to Q4</li>
              </ul>
            </div>
          </div>
        )}
        {tab === "Mind map" && (
          <svg viewBox="0 0 640 300" className="h-full w-full" aria-hidden="true">
            <rect x="10" y="130" width="150" height="44" rx="8" fill="#141414" />
            <text x="85" y="157" textAnchor="middle" fill="#fff" fontSize="15" fontFamily="var(--font-sans)">Q3 roadmap sync</text>
            {[
              { y: 40, l: "Offline mode", c: "#0F5257", k: ["Sync engine stable", "Ship as limited beta"] },
              { y: 118, l: "Billing", c: "#B4532A", k: ["Usage totals for finance"] },
              { y: 190, l: "Analytics", c: "#5F6B2E", k: ["Moves to next quarter"] },
              { y: 262, l: "Next steps", c: "#A8445E", k: ["Migration plan by Friday", "Schema by Wednesday"] },
            ].map((b) => (
              <g key={b.l}>
                <path d={`M160 152 C 200 152, 200 ${b.y}, 240 ${b.y}`} fill="none" stroke={b.c} strokeWidth="2" />
                <circle cx="240" cy={b.y} r="4.5" fill={b.c} />
                <text x="252" y={b.y + 5} fontSize="15" fill="#141414" fontFamily="var(--font-sans)">{b.l}</text>
                {b.k.map((k, j) => {
                  const ky = b.y + (j - (b.k.length - 1) / 2) * 24;
                  return (
                    <g key={k}>
                      <path d={`M372 ${b.y} C 396 ${b.y}, 396 ${ky}, 420 ${ky}`} fill="none" stroke={b.c} strokeOpacity="0.5" strokeWidth="1.5" />
                      <text x="428" y={ky + 5} fontSize="14" fill="#383D4F" fontFamily="var(--font-sans)">{k}</text>
                    </g>
                  );
                })}
              </g>
            ))}
          </svg>
        )}
        {tab === "Action items" && (
          <ul className="flex flex-col">
            {ITEMS.map((it, i) => (
              <li key={it.text} className="border-b border-line-soft last:border-0">
                <label className="flex cursor-pointer items-start gap-3.5 py-3">
                  <input
                    type="checkbox"
                    className="m-check mt-0.5 flex-none"
                    checked={done[i]}
                    onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span className="flex flex-col gap-1">
                    <span className={cx("text-[16px] leading-snug transition-colors", done[i] ? "text-subtle line-through" : "text-ink")}>{it.text}</span>
                    {(it.who || it.due) && (
                      <span className="flex gap-2 text-[13px] text-muted">
                        {it.who && <span className="rounded-md bg-chip px-2 py-0.5">{it.who}</span>}
                        {it.due && <span className="rounded-md bg-chip px-2 py-0.5">Due: {it.due}</span>}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

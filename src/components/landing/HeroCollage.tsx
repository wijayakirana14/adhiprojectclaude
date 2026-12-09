"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

const CYCLE_MS = 2800;

function Piece({ style, className, children }: { style: CSSProperties; className?: string; children: ReactNode }) {
  return (
    <div className={cx("absolute overflow-hidden rounded-[12px] border border-line bg-surface p-4 shadow-pop sm:p-5", className)} style={style}>
      {children}
    </div>
  );
}

function Pill({ tone, children }: { tone: "ok" | "run"; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-medium",
        tone === "ok" ? "bg-ok-soft text-ok-ink" : "bg-accent-soft text-accent",
      )}
    >
      {tone === "run" && <span className="size-1.5 rounded-full bg-accent" />}
      {children}
    </span>
  );
}

function Tick({ on }: { on?: boolean }) {
  return (
    <span className={cx("mt-0.5 grid size-[18px] flex-none place-items-center rounded-[5px] border-[1.5px]", on ? "border-accent bg-accent" : "border-line-strong")}>
      {on && (
        <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 6.4l2.6 2.6L10 3.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

const SETS: ReactNode[] = [
  // 1 · summary and action items
  <>
    <Piece style={{ left: "2%", top: "8%", width: "64%" }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[17px] font-medium">Q3 roadmap sync</span>
        <Pill tone="ok">Completed</Pill>
      </div>
      <div className="mt-3 text-[13px] font-medium text-subtle">Decisions</div>
      <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-[15px] leading-snug text-ink-2 marker:text-faint">
        <li>Offline mode ships as a beta first.</li>
        <li>No billing features this quarter.</li>
        <li>Analytics revamp moves to Q4.</li>
      </ul>
    </Piece>
    <Piece style={{ left: "32%", top: "42%", width: "66%" }} className="bg-field-sand">
      <div className="text-[13px] font-medium text-subtle">Action items · 1 of 3 done</div>
      <div className="mt-3 flex flex-col gap-3 text-[15px] leading-snug">
        <div className="flex gap-2.5">
          <Tick on />
          <span className="text-subtle line-through">Share beta scope with support</span>
        </div>
        <div className="flex gap-2.5">
          <Tick />
          <span>
            Draft migration plan <span className="text-subtle">· Sekar · Friday</span>
          </span>
        </div>
        <div className="flex gap-2.5">
          <Tick />
          <span>
            Send sync schema <span className="text-subtle">· Wednesday</span>
          </span>
        </div>
      </div>
    </Piece>
    <Piece style={{ left: "6%", top: "76%", width: "44%" }} className="max-sm:hidden">
      <div className="text-[13px] text-subtle">Email · just now</div>
      <div className="mt-1 text-[14px] font-medium">Your notes are ready</div>
    </Piece>
  </>,
  // 2 · upload and progress
  <>
    <Piece style={{ left: "2%", top: "8%", width: "62%" }} className="bg-field-peach">
      <div className="text-[13px] font-medium text-subtle">Transcript</div>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
        “On offline mode, the sync engine is in good shape, but conflict handling still needs work. I&apos;d rather ship it as a beta…”
      </p>
    </Piece>
    <Piece style={{ left: "34%", top: "40%", width: "64%" }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[15px] font-medium">Summarizing</span>
        <span className="font-display text-[22px] font-medium text-accent">62%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-chip">
        <div className="h-full w-[62%] rounded-full bg-accent" />
      </div>
      <ol className="mt-3 flex flex-col gap-2 text-[15px]">
        <li className="flex justify-between">
          <span>Transcribing</span>
          <span className="text-subtle">Done</span>
        </li>
        <li className="flex justify-between font-medium">
          <span>Summarizing</span>
          <span className="font-normal text-accent">In progress</span>
        </li>
        <li className="flex justify-between text-subtle">
          <span>Action items</span>
          <span />
        </li>
      </ol>
    </Piece>
    <Piece style={{ left: "4%", top: "76%", width: "44%" }} className="max-sm:hidden">
      <div className="text-[14px] font-medium">weekly-standup.m4a</div>
      <div className="mt-1 text-[13px] text-subtle">61.9 MB · uploaded</div>
    </Piece>
  </>,
  // 3 · mind map
  <>
    <Piece style={{ left: "2%", top: "8%", width: "96%", height: "58%" }} className="p-0 sm:p-0">
      <MiniMap />
    </Piece>
    <Piece style={{ left: "40%", top: "70%", width: "56%" }} className="bg-field-pink">
      <div className="text-[13px] font-medium text-subtle">Mind map</div>
      <div className="mt-1 text-[14px] leading-snug">Zoom, pan and fold every branch of the meeting.</div>
    </Piece>
  </>,
];

function MiniMap() {
  const branches = [
    { y: 34, label: "Offline mode", kids: ["Beta first", "Conflict handling"] },
    { y: 104, label: "Billing", kids: ["Usage totals"] },
    { y: 164, label: "Analytics", kids: ["Moves to Q4"] },
    { y: 224, label: "Next steps", kids: ["Plan by Friday", "Schema Wednesday"] },
  ];
  const colors = ["#0F5257", "#B4532A", "#5F6B2E", "#A8445E"];
  return (
    <svg viewBox="0 0 560 260" className="h-full w-full" aria-hidden="true">
      <rect x="16" y="110" width="128" height="40" rx="8" fill="#141414" />
      <text x="80" y="135" textAnchor="middle" fill="#fff" fontSize="14" fontFamily="var(--font-sans)">Q3 roadmap</text>
      {branches.map((b, i) => (
        <g key={b.label}>
          <path d={`M144 130 C 180 130, 180 ${b.y}, 214 ${b.y}`} fill="none" stroke={colors[i]} strokeWidth="2" />
          <circle cx="214" cy={b.y} r="4" fill={colors[i]} />
          <text x="224" y={b.y + 5} fontSize="14" fill="#141414" fontFamily="var(--font-sans)">{b.label}</text>
          {b.kids.map((k, j) => {
            const ky = b.y + (j - (b.kids.length - 1) / 2) * 22;
            return (
              <g key={k}>
                <path d={`M330 ${b.y} C 350 ${b.y}, 350 ${ky}, 370 ${ky}`} fill="none" stroke={colors[i]} strokeOpacity="0.55" strokeWidth="1.5" />
                <text x="378" y={ky + 4} fontSize="13" fill="#383D4F" fontFamily="var(--font-sans)">{k}</text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** Under 640px the collage holds set one, stacked full width so its text stays 15px. */
function PhoneSet() {
  return (
    <div className="flex flex-col gap-3 sm:hidden" role="img" aria-label="A finished note: its summary and action items">
      <div aria-hidden="true" className="rounded-[12px] border border-line bg-surface p-4 shadow-pop">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[17px] font-medium">Q3 roadmap sync</span>
          <Pill tone="ok">Completed</Pill>
        </div>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-4 text-[15px] leading-snug text-ink-2 marker:text-faint">
          <li>Offline mode ships as a beta first.</li>
          <li>Analytics revamp moves to Q4.</li>
        </ul>
      </div>
      <div aria-hidden="true" className="ml-6 rounded-[12px] border border-line bg-field-sand p-4 shadow-pop">
        <div className="text-[13px] font-medium text-subtle">Action items · 1 of 2 done</div>
        <div className="mt-2.5 flex flex-col gap-2.5 text-[15px] leading-snug">
          <div className="flex gap-2.5">
            <Tick on />
            <span className="text-subtle line-through">Share beta scope with support</span>
          </div>
          <div className="flex gap-2.5">
            <Tick />
            <span>Draft migration plan <span className="text-subtle">· Sekar</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The dealt moment for the triptych hero: the sets crossfade (0.7 s) every 2.8 s, with a pause disc.
 *  Nothing moves inside a set; a phone and reduced motion hold set one. */
export function HeroCollage() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [canPlay, setCanPlay] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px) and (prefers-reduced-motion: no-preference)");
    const set = () => setCanPlay(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    if (!canPlay || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % SETS.length), CYCLE_MS);
    return () => clearInterval(t);
  }, [canPlay, paused]);

  const shown = canPlay ? i : 0;

  return (
    <>
    <PhoneSet />
    <div className="relative hidden h-[560px] w-full sm:block lg:h-full">
      <div className="absolute inset-0" role="img" aria-label="A finished note: its summary, action items, transcript, processing progress and mind map">
      {SETS.map((set, n) => (
        <div
          key={n}
          aria-hidden="true"
          className={cx("absolute inset-0 transition-opacity duration-700 ease-in-out", n === shown ? "opacity-100" : "pointer-events-none opacity-0")}
        >
          {set}
        </div>
      ))}
      </div>
      {canPlay && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play the preview" : "Pause the preview"}
          className="btn-motion absolute bottom-[2%] right-[2%] z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-ink"
        >
          {paused ? (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5v9l7.5-4.5z" fill="currentColor" /></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5h2v9H4zM8 2.5h2v9H8z" fill="currentColor" /></svg>
          )}
        </button>
      )}
    </div>
    </>
  );
}

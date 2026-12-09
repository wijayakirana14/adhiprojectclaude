"use client";

import { useEffect, useRef, useState } from "react";

/** A diagram card (diagrams.md): one input, a main processor, three parallel lanes, pulses along the lines.
 *  Pulses run on SMIL and stop with the pause disc or under reduced motion. */
export function PipelineDiagram() {
  const svg = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.current?.pauseAnimations();
      setPaused(true);
    }
  }, []);

  const toggle = () => {
    if (!svg.current) return;
    if (paused) svg.current.unpauseAnimations();
    else svg.current.pauseAnimations();
    setPaused(!paused);
  };

  const lanes = [
    { y: 70, label: "Summary", tail: "C 340 170, 340 70, 380 70 L 470 70" },
    { y: 170, label: "Action items", tail: "L 470 170" },
    { y: 270, label: "Mind map", tail: "C 340 170, 340 270, 380 270 L 470 270" },
  ].map((l) => ({ ...l, path: `M300 170 ${l.tail}` }));

  const node = "fill-white stroke-[color-mix(in_oklab,#141414_14%,transparent)]";

  return (
    <div className="relative rounded-[20px] border border-line bg-surface">
      <div className="overflow-x-auto p-4 sm:p-6">
      <svg ref={svg} viewBox="0 0 700 340" className="h-auto w-full min-w-[620px]" role="img" aria-label="A recording goes to transcription, then to summary, action items and mind map in parallel, then to your email">
        {/* lines */}
        <path d="M150 170 L 200 170" stroke="#141414" strokeOpacity=".22" strokeWidth="2" fill="none" />
        {lanes.map((l) => (
          <path key={l.label} d={l.path} stroke="#141414" strokeOpacity=".22" strokeWidth="2" fill="none" />
        ))}
        {lanes.map((l) => (
          <path key={l.label + "o"} d={`M590 ${l.y} C 620 ${l.y}, 610 170, 630 170`} stroke="#141414" strokeOpacity=".22" strokeWidth="2" fill="none" />
        ))}

        {/* pulses */}
        {lanes.map((l, i) => (
          <circle key={l.label + "p"} r="5" fill="#0F5257" className="pulse">
            <animateMotion dur="3.2s" begin={`${i * 0.25}s`} repeatCount="indefinite" path={`M150 170 L 300 170 ${l.tail}`} />
          </circle>
        ))}

        {/* input */}
        <rect x="20" y="140" width="130" height="60" rx="12" className={node} strokeWidth="1" />
        <text x="85" y="166" textAnchor="middle" fontSize="15" fill="#141414" fontFamily="var(--font-sans)">Recording</text>
        <text x="85" y="186" textAnchor="middle" fontSize="13" fill="#4A5068" fontFamily="var(--font-mono)">.m4a · 61.9 MB</text>

        {/* processor */}
        <rect x="200" y="135" width="100" height="70" rx="12" fill="#141414" />
        <text x="250" y="175" textAnchor="middle" fontSize="15" fill="#C3D7E5" fontFamily="var(--font-sans)">Transcribe</text>

        {/* lanes */}
        {lanes.map((l, i) => (
          <g key={l.label + "n"}>
            <rect x="470" y={l.y - 26} width="120" height="52" rx="12" fill={["#E6DCCD", "#F9CDBD", "#CFD3CB"][i]} />
            <text x="530" y={l.y + 5} textAnchor="middle" fontSize="15" fill="#141414" fontFamily="var(--font-sans)">{l.label}</text>
          </g>
        ))}

        {/* output */}
        <circle cx="660" cy="170" r="28" fill="#0F5257" />
        <path d="M647 162h26v17h-26z M647 163l13 9 13-9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={paused ? "Play the diagram" : "Pause the diagram"}
        className="btn-motion absolute bottom-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-ink"
      >
        {paused ? (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5v9l7.5-4.5z" fill="currentColor" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5h2v9H4zM8 2.5h2v9H8z" fill="currentColor" /></svg>
        )}
      </button>
    </div>
  );
}

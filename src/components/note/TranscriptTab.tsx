"use client";

import { useEffect, useState } from "react";
import { countWords } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { IconCheck, IconCopy } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

export function TranscriptTab({ text }: { text: string }) {
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2200);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  };

  // Rendered as plain text nodes: model output is never interpreted as HTML.
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());

  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
        <span className="text-sm tabular-nums text-subtle">{countWords(text).toLocaleString("en-US")} words</span>
        <button
          type="button"
          onClick={() => void copy()}
          className={cx(
            "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium transition-[background-color,color,transform] hover:bg-canvas active:scale-[0.98]",
            copied === "ok" ? "text-ok-ink" : copied === "fail" ? "text-err-pill" : "text-ink",
          )}
        >
          {copied === "ok" ? <IconCheck size={16} /> : <IconCopy size={16} />}
          <span aria-live="polite">{copied === "ok" ? "Copied" : copied === "fail" ? "Couldn't copy" : "Copy transcript"}</span>
        </button>
      </div>
      <div
        tabIndex={0}
        aria-label="Transcript text"
        className="flex max-h-[60vh] flex-col gap-3.5 overflow-y-auto px-4 py-5 text-base leading-[1.75] text-ink-2 sm:max-h-[520px] sm:px-6"
      >
        {paragraphs.length ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p}</p>) : <p className="text-subtle">The transcript is empty.</p>}
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { countWords } from "@/lib/format";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { transcriptParagraphs, transcriptText, type DocumentHeader } from "@/lib/minutes";
import { transcriptDocx } from "@/lib/note-docx";
import { textBlob } from "@/lib/note-export";
import { CopyButton } from "./CopyButton";
import { DocumentHeading } from "./DocumentHeading";
import { DownloadButton } from "./DownloadButton";

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Plain text only: model output is never interpreted as HTML (PRD §12). */
export function TranscriptTab({ title, text, starts, rows }: { title: string; text: string; starts: number[]; rows: DocumentHeader["rows"] }) {
  const { t, formatNumber } = useLocale();
  const [query, setQuery] = useState("");
  const [hit, setHit] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const paragraphs = useMemo(() => transcriptParagraphs(text, starts), [text, starts]);
  const header: DocumentHeader = { heading: t.minutes.transcriptHeading, title, rows };
  const documentText = transcriptText(header, paragraphs);
  const q = query.trim();
  const re = useMemo(() => (q ? new RegExp(`(${escapeRegExp(q)})`, "gi") : null), [q]);

  const total = useMemo(() => {
    if (!re) return 0;
    return paragraphs.reduce((n, p) => n + (p.text.match(re)?.length ?? 0), 0);
  }, [paragraphs, re]);

  useEffect(() => setHit(0), [q]);

  // Bring the current match into view.
  useEffect(() => {
    if (!total) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-hit="${hit}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [hit, total]);

  const go = (delta: number) => {
    if (!total) return;
    setHit((h) => (((h + delta) % total) + total) % total);
  };

  let counter = 0;
  const renderParagraph = (p: string) => {
    if (!re) return p;
    return p.split(re).map((part, i) => {
      if (i % 2 === 1) {
        const n = counter++;
        return (
          <mark key={i} data-hit={n} className={n === hit ? "is-current" : undefined}>
            {part}
          </mark>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="mx-auto w-full max-w-[820px] px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {t.transcript.title}
          <span className="tabular ml-2 font-normal normal-case tracking-normal">{fill(t.transcript.words, { count: formatNumber(countWords(text)) })}</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={documentText} label={t.transcript.copy} disabled={!text.trim()} />
          <DownloadButton
            title={title}
            section={t.note.transcript}
            label={t.common.download}
            disabled={!text.trim()}
            formats={[
              { ext: "docx", label: t.common.formatWord, create: () => transcriptDocx(header, paragraphs) },
              { ext: "txt", label: t.common.formatText, create: () => textBlob(documentText) },
            ]}
          />
        </div>
      </div>

      {paragraphs.length > 0 && (
        <div className="sticky top-14 z-10 -mx-1 mt-3 bg-background px-1 pb-2 pt-1 lg:top-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    go(e.shiftKey ? -1 : 1);
                  }
                }}
                placeholder={t.transcript.searchPlaceholder}
                aria-label={t.transcript.search}
                className="h-9 w-full rounded-md border border-border bg-background pl-9 pr-8 text-[13px] placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t.transcript.clearSearch}
                  className="absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {q && (
              <div className="flex shrink-0 items-center gap-1">
                <span className="tabular text-[12px] text-muted-foreground" aria-live="polite">
                  {total === 0 ? 0 : hit + 1} / {total}
                </span>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  disabled={total === 0}
                  aria-label={t.transcript.previousResult}
                  className="grid size-7 place-items-center rounded border border-border text-muted-foreground hover:bg-muted disabled:opacity-40"
                >
                  <ChevronUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={total === 0}
                  aria-label={t.transcript.nextResult}
                  className="grid size-7 place-items-center rounded border border-border text-muted-foreground hover:bg-muted disabled:opacity-40"
                >
                  <ChevronDown className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {q && total === 0 && (
        <div className="mt-4 rounded-lg border border-border bg-sidebar/60 px-4 py-6 text-center">
          <p className="text-sm font-medium text-ink">{t.transcript.noResultsTitle}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{fill(t.transcript.noResultsFor, { query: q })}</p>
        </div>
      )}

      {paragraphs.length > 0 && (
        <div className="mt-3">
          <DocumentHeading header={header} />
        </div>
      )}

      <div ref={listRef} aria-label={t.transcript.textLabel} className="mt-3 flex flex-col gap-1">
        {paragraphs.length ? (
          paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-wrap rounded-md border-l-2 border-transparent py-2 pl-3 pr-2 text-[14.5px] leading-7 text-foreground/90 hover:bg-muted/50">
              {p.time && <span className="tabular mr-2 text-[12.5px] font-semibold text-muted-foreground">[{p.time}]</span>}
              {renderParagraph(p.text)}
            </p>
          ))
        ) : (
          <p className="mt-6 text-center text-sm text-muted-foreground">{t.transcript.empty}</p>
        )}
      </div>
    </div>
  );
}

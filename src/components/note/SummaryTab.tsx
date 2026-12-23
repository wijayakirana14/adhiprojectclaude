"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles } from "lucide-react";
import type { ActionItem } from "@/shared/contracts/api";
import { followUpHeading, minutesText, sortItems, toMinutes, type DocumentHeader, type TaskLabels } from "@/lib/minutes";
import { minutesDocx } from "@/lib/note-docx";
import { textBlob } from "@/lib/note-export";
import { useLocale } from "@/lib/i18n/locale-provider";
import { CopyButton } from "./CopyButton";
import { DocumentHeading } from "./DocumentHeading";
import { DownloadButton } from "./DownloadButton";

/** Model output is untrusted (PRD §12): raw HTML is skipped, never rendered. */
export function SummaryTab({ title, markdown, items, rows, labels }: { title: string; markdown: string; items: ActionItem[]; rows: DocumentHeader["rows"]; labels: TaskLabels }) {
  const { t } = useLocale();
  const empty = !markdown.trim();
  const minutes = toMinutes(markdown);
  const header: DocumentHeader = { heading: t.minutes.heading, title, rows };
  const followUp = { heading: followUpHeading(minutes.sections, t.minutes.followUp), items, labels };
  const text = minutesText(header, minutes.markdown, followUp);

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-8 sm:px-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          <Sparkles className="size-3.5 text-accent" aria-hidden />
          {t.summary.title}
        </h2>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={text} label={t.summary.copy} disabled={empty} />
          <DownloadButton
            title={title}
            section={t.note.summary}
            label={t.common.download}
            disabled={empty}
            formats={[
              { ext: "docx", label: t.common.formatWord, create: () => minutesDocx(header, minutes.markdown, followUp) },
              { ext: "txt", label: t.common.formatText, create: () => textBlob(text) },
            ]}
          />
        </div>
      </div>

      <article className="rounded-xl border border-border bg-surface px-5 py-6 sm:px-7">
        {empty ? (
          <p className="text-muted-foreground">{t.summary.empty}</p>
        ) : (
          <>
            <DocumentHeading header={header} />
            <div className="prose-note mt-6">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                skipHtml
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                      {children}
                    </a>
                  ),
                  img: () => null,
                }}
              >
                {minutes.markdown}
              </ReactMarkdown>
            </div>

            <h2 className="mt-8 text-[16px] font-semibold tracking-[-0.015em] text-ink">{followUp.heading}</h2>
            {items.length === 0 ? (
              <p className="mt-2.5 text-[15px] text-foreground/90">{labels.none}</p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-lg border border-border" tabIndex={0} role="region" aria-label={followUp.heading}>
                <table className="w-full min-w-[540px] border-collapse text-left text-[13.5px]">
                  <thead className="bg-muted/60 text-[12px] text-muted-foreground">
                    <tr>
                      {[labels.number, labels.task, labels.assignee, labels.due, labels.status].map((label) => (
                        <th key={label} scope="col" className="px-3 py-2 font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortItems(items).map((item, i) => (
                      <tr key={item.id} className="border-t border-border align-top">
                        <td className="tabular px-3 py-2.5 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2.5">{item.text}</td>
                        <td className="px-3 py-2.5">{item.assignee ?? "-"}</td>
                        <td className="px-3 py-2.5">{item.dueText ?? "-"}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">{item.isDone ? labels.done : labels.open}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </article>
    </div>
  );
}

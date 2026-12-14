"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { CopyButton } from "./CopyButton";

/** Model output is untrusted (PRD §12): raw HTML is skipped, never rendered. */
export function SummaryTab({ markdown }: { markdown: string }) {
  const { t } = useLocale();
  const empty = !markdown.trim();

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-8 sm:px-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          <Sparkles className="size-3.5 text-accent" aria-hidden />
          {t.summary.title}
        </h2>
        <CopyButton text={markdown} label={t.summary.copy} disabled={empty} />
      </div>

      <article className="prose-note rounded-xl border border-border bg-surface px-5 py-6 sm:px-7">
        {empty ? (
          <p className="text-muted-foreground">{t.summary.empty}</p>
        ) : (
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
            {markdown}
          </ReactMarkdown>
        )}
      </article>
    </div>
  );
}

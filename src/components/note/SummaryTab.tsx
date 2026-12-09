import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Card } from "@/components/ui/Card";

/** Model output is untrusted (PRD §12): raw HTML is skipped, never rendered. */
export function SummaryTab({ markdown }: { markdown: string }) {
  return (
    <Card className="px-5 py-6 sm:px-8 sm:py-7">
      <article className="prose-note">
        {markdown.trim() ? (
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
        ) : (
          <p className="text-subtle">No summary was generated.</p>
        )}
      </article>
    </Card>
  );
}

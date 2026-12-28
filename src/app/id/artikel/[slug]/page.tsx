import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ARTICLES, ARTICLES_PATH, articlePath, findArticle, formatArticleDate } from "@/content/articles";
import { articleJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = findArticle((await params).slug);
  if (!article) return {};
  const { title, description, published, updated } = article;
  const url = articlePath(article);
  return {
    title: { absolute: `${title} | RecordCraft` },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "RecordCraft", locale: "id_ID", type: "article", publishedTime: published, modifiedTime: updated },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = findArticle((await params).slug);
  if (!article) notFound();

  return (
    <>
      {/* Fixed content from this repository, never user input. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)).replace(/</g, "\\u003c") }} />
      <nav aria-label="Lokasi halaman" className="mb-5 text-[13px] text-muted-foreground">
        <Link href="/id" className="underline-offset-4 hover:text-ink hover:underline">
          Beranda
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <Link href={ARTICLES_PATH} className="underline-offset-4 hover:text-ink hover:underline">
          Artikel
        </Link>
      </nav>
      <article>
        <h1 className="text-balance text-[32px] font-medium leading-[1.15] tracking-[-0.025em] text-ink sm:text-[38px]">{article.title}</h1>
        <p className="mt-4 text-[13px] text-muted-foreground">
          Tim RecordCraft · <time dateTime={article.updated}>{formatArticleDate(article.updated)}</time>
        </p>
        <div className="prose-note prose-article mt-8">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children }) =>
                href?.endsWith(".docx") ? (
                  <a href={href} download>
                    {children}
                  </a>
                ) : (
                  <Link href={href ?? "/id"}>{children}</Link>
                ),
              // Wide tables scroll on their own instead of stretching the page on phones.
              table: ({ children }) => (
                <div className="overflow-x-auto">
                  <table className="min-w-[480px]">{children}</table>
                </div>
              ),
            }}
          >
            {article.body}
          </ReactMarkdown>
        </div>
      </article>

      <aside className="mt-12 rounded-xl border border-border bg-surface p-6">
        <h2 className="text-[18px] font-medium tracking-[-0.015em] text-ink">Punya rekaman rapat yang belum dibuat notulennya?</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-foreground/85">Coba RecordCraft dengan 1 jam rekaman gratis setiap bulan.</p>
        <Link href="/login" className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground">
          Unggah rekaman
        </Link>
      </aside>

      <nav aria-label="Artikel lain" className="mt-10">
        <h2 className="text-[16px] font-medium text-ink">Baca juga</h2>
        <ul className="mt-3 space-y-2 text-[14.5px]">
          {ARTICLES.filter((a) => a !== article).map((a) => (
            <li key={a.slug}>
              <Link href={articlePath(a)} className="font-medium text-accent underline underline-offset-4">
                {a.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ARTICLES, ARTICLES_PATH, articlePath, formatArticleDate } from "@/content/articles";

const title = "Artikel Notulen dan Transkrip Rapat | RecordCraft";
const description = "Panduan praktis membuat notulen rapat, menyusun formatnya, dan mengubah rekaman rapat menjadi teks bahasa Indonesia.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: ARTICLES_PATH },
  openGraph: { title, description, url: ARTICLES_PATH, siteName: "RecordCraft", locale: "id_ID", type: "website" },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
};

export default function ArticlesPage() {
  return (
    <>
      <h1 className="text-[32px] font-medium leading-tight tracking-[-0.025em] text-ink">Artikel</h1>
      <p className="mt-3 text-[15px] leading-[1.75] text-foreground/90">Panduan praktis seputar notulen dan transkrip rapat.</p>
      <ul className="mt-9 divide-y divide-border border-y border-border">
        {ARTICLES.map((article) => (
          <li key={article.slug} className="py-6">
            <h2 className="text-[19px] font-medium tracking-[-0.015em] text-ink">
              <Link href={articlePath(article)} className="underline-offset-4 hover:underline">
                {article.title}
              </Link>
            </h2>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-foreground/85">{article.description}</p>
            <time dateTime={article.published} className="mt-2 block text-[12.5px] text-muted-foreground">
              {formatArticleDate(article.published)}
            </time>
          </li>
        ))}
      </ul>
    </>
  );
}

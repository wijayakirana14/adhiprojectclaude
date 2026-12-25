/** Indonesian only; each article lives at /id/artikel/{slug}. */
export interface Article {
  slug: string;
  title: string;
  /** Shown in search results; keep it under 160 characters. */
  description: string;
  /** YYYY-MM-DD */
  published: string;
  updated: string;
  /** Markdown, starting at "##"; the page adds the title. */
  body: string;
}

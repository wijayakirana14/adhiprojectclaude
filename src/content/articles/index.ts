import { contohPerKebutuhan } from "./contoh-per-kebutuhan";
import { formatNotulen } from "./format-notulen";
import { notulenDariRekaman } from "./notulen-dari-rekaman";
import { rekamanMenjadiTeks } from "./rekaman-menjadi-teks";
import type { Article } from "./types";

export type { Article };

export const ARTICLES: Article[] = [contohPerKebutuhan, notulenDariRekaman, formatNotulen, rekamanMenjadiTeks];

export const ARTICLES_PATH = "/id/artikel";
export const articlePath = (article: Article) => `${ARTICLES_PATH}/${article.slug}`;
export const findArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);

export const formatArticleDate = (date: string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

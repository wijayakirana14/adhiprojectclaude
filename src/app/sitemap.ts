import type { MetadataRoute } from "next";
import { ARTICLES, ARTICLES_PATH, articlePath } from "@/content/articles";
import { LANDING_LANGUAGES, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const languages = Object.fromEntries(Object.entries(LANDING_LANGUAGES).map(([lang, path]) => [lang, base + path]));
  return [
    { url: `${base}/`, alternates: { languages } },
    { url: `${base}/id`, alternates: { languages } },
    { url: base + ARTICLES_PATH },
    ...ARTICLES.map((a) => ({ url: base + articlePath(a), lastModified: a.updated })),
    { url: `${base}/privacy` },
  ];
}

import type { MetadataRoute } from "next";
import { ARTICLES, ARTICLES_PATH, articlePath } from "@/content/articles";
import { LANDING_LANGUAGES, PRICING_LANGUAGES, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const absolute = (paths: Record<string, string>) => Object.fromEntries(Object.entries(paths).map(([lang, path]) => [lang, base + path]));
  const languages = absolute(LANDING_LANGUAGES);
  const pricing = absolute(PRICING_LANGUAGES);
  return [
    { url: `${base}/`, alternates: { languages } },
    { url: `${base}/id`, alternates: { languages } },
    { url: `${base}/pricing`, alternates: { languages: pricing } },
    { url: `${base}/id/harga`, alternates: { languages: pricing } },
    { url: base + ARTICLES_PATH },
    ...ARTICLES.map((a) => ({ url: base + articlePath(a), lastModified: a.updated })),
    { url: `${base}/privacy` },
    { url: `${base}/terms` },
  ];
}

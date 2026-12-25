import type { MetadataRoute } from "next";
import { LANDING_LANGUAGES, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const languages = Object.fromEntries(Object.entries(LANDING_LANGUAGES).map(([lang, path]) => [lang, base + path]));
  return [
    { url: `${base}/`, alternates: { languages } },
    { url: `${base}/id`, alternates: { languages } },
    { url: `${base}/privacy` },
  ];
}

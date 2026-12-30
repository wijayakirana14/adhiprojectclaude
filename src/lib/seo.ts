// Search and sharing metadata of the public pages. Everything else stays noindex (root layout).
import type { Metadata } from "next";
import { ARTICLES_PATH, articlePath, type Article } from "@/content/articles";
import { homePath, pricingPath, type Locale } from "./i18n/config";

/** Public origin; read at request time because `next build` has no APP_URL. */
export const siteUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

const COPY: Record<Locale, { title: string; description: string; ogLocale: string }> = {
  en: {
    title: "AI Meeting Notes from Your Recordings | RecordCraft",
    description:
      "Turn a meeting recording into a transcript, summary, mind map and action items. Upload MP3, M4A or WAV and get AI meeting notes. 1 free hour every month.",
    ogLocale: "en_US",
  },
  id: {
    title: "Notulen Rapat AI dari Rekaman Audio | RecordCraft",
    description:
      "Ubah rekaman rapat jadi notulen otomatis: transkrip, ringkasan, peta pikiran, dan daftar tugas. Unggah MP3, M4A, atau WAV. Gratis 1 jam setiap bulan.",
    ogLocale: "id_ID",
  },
};

export const LANDING_LANGUAGES = { en: "/", id: "/id", "x-default": "/" };

const PRICING_COPY: typeof COPY = {
  en: {
    title: "Pricing: AI Meeting Notes from Rp25,000 | RecordCraft",
    description: "RecordCraft plans for turning meeting recordings into transcripts, summaries, mind maps and tasks. 1 free hour every month, no automatic charges.",
    ogLocale: "en_US",
  },
  id: {
    title: "Harga Paket Notulen Rapat AI | RecordCraft",
    description: "Daftar harga RecordCraft: ubah rekaman rapat jadi transkrip, ringkasan, peta pikiran, dan daftar tugas. Gratis 1 jam per bulan, paket mulai Rp25.000.",
    ogLocale: "id_ID",
  },
};

export const PRICING_LANGUAGES = { en: pricingPath("en"), id: pricingPath("id"), "x-default": pricingPath("en") };

export const landingMetadata = (locale: Locale) => publicMetadata(COPY[locale], homePath(locale), LANDING_LANGUAGES);
export const pricingMetadata = (locale: Locale) => publicMetadata(PRICING_COPY[locale], pricingPath(locale), PRICING_LANGUAGES);

function publicMetadata({ title, description, ogLocale }: (typeof COPY)[Locale], url: string, languages: Record<string, string>): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages },
    openGraph: { title, description, url, siteName: "RecordCraft", locale: ogLocale, type: "website" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export function landingJsonLd(locale: Locale) {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${base}/#organization`, name: "RecordCraft", url: `${base}/`, logo: `${base}/apple-icon` },
      { "@type": "WebSite", "@id": `${base}/#website`, name: "RecordCraft", url: `${base}/`, inLanguage: ["en", "id"], publisher: { "@id": `${base}/#organization` } },
      {
        "@type": "WebApplication",
        name: "RecordCraft",
        url: base + homePath(locale),
        description: COPY[locale].description,
        inLanguage: locale,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
        publisher: { "@id": `${base}/#organization` },
      },
    ],
  };
}

export function articleJsonLd(article: Article) {
  const base = siteUrl();
  const organization = { "@type": "Organization", "@id": `${base}/#organization`, name: "RecordCraft", url: `${base}/`, logo: `${base}/apple-icon` };
  const crumbs: Array<[name: string, path: string]> = [
    ["Beranda", "/id"],
    ["Artikel", ARTICLES_PATH],
    [article.title, articlePath(article)],
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: article.title,
        description: article.description,
        image: `${base}${articlePath(article)}/opengraph-image`,
        datePublished: article.published,
        dateModified: article.updated,
        inLanguage: "id",
        mainEntityOfPage: base + articlePath(article),
        author: organization,
        publisher: organization,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: base + path })),
      },
    ],
  };
}

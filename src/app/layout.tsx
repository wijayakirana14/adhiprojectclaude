import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { LOCALE_COOKIE, LOCALE_HEADER, parseLocale } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo";
import { SkipLink } from "@/components/SkipLink";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

const metadata: Metadata = {
  title: { default: "RecordCraft — Every meeting, brought into focus", template: "%s · RecordCraft" },
  description:
    "Upload a meeting recording and get a transcript, an executive summary, a mind map and a checklist of action items, plus an email when it's ready.",
  openGraph: {
    title: "RecordCraft — Every meeting, brought into focus",
    description: "A transcript, a summary, a mind map and action items from one recording.",
    type: "website",
  },
  // Private by default; public pages opt in.
  robots: { index: false },
};

export const generateMetadata = (): Metadata => ({ ...metadata, metadataBase: new URL(siteUrl()) });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3eb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1715" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = parseLocale((await headers()).get(LOCALE_HEADER) ?? (await cookies()).get(LOCALE_COOKIE)?.value);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${sans.variable} ${mono.variable} min-h-dvh antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="rc-theme">
          <LocaleProvider initialLocale={locale}>
            <SkipLink />
            {children}
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

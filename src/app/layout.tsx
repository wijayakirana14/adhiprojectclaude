import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Onest } from "next/font/google";
import "./globals.css";

// Dealt pairing: onest (Onest + JetBrains Mono). Weights 400 and 500 only.
const onest = Onest({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-onest", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: { default: "AI Notetaker — AI notes for recorded meetings", template: "%s · AI Notetaker" },
  description:
    "Upload a meeting recording and get a transcript, an executive summary, a mind map and a checklist of action items, plus an email when it's ready.",
  openGraph: {
    title: "AI Notetaker — AI notes for recorded meetings",
    description: "A transcript, a summary, a mind map and action items from one recording.",
    type: "website",
  },
  robots: { index: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#C3D7E5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${mono.variable}`} data-type="software" data-radius="soft" data-buttons="solid">
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}

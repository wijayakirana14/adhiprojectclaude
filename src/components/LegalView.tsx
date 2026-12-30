"use client";

import Link from "next/link";
import { PreferencesMenu } from "@/components/PreferencesMenu";
import { Logo } from "@/components/ui/Logo";
import { homePath, type Locale } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";

export interface LegalDocument {
  title: string;
  updated: string;
  intro: string;
  sections: { id?: string; title: string; items?: [string, string][]; body?: string[] }[];
  contactTitle: string;
  contactBody: string;
  contactMissing: string;
}

/** Layout of the public legal pages: privacy policy and terms. */
export function LegalView({ document, updated, contact }: { document: Record<Locale, LegalDocument>; updated: string; contact: string | null }) {
  const { locale, t, formatDate } = useLocale();
  const p = document[locale];
  return (
    <div className="min-h-dvh bg-background px-5 pb-20 pt-5 sm:px-8">
      <header className="mx-auto flex max-w-[720px] items-center justify-between">
        <Link href={homePath(locale)} aria-label="RecordCraft">
          <Logo size={28} />
        </Link>
        <PreferencesMenu placement="down" align="right" />
      </header>

      <main id="main" className="mx-auto mt-12 max-w-[720px]">
        <h1 className="text-[30px] font-medium leading-tight tracking-[-0.025em] text-ink">{p.title}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {p.updated} {formatDate(`${updated}T00:00:00Z`, { dateStyle: "long", timeZone: "UTC" })}
        </p>
        <p className="mt-6 text-[15px] leading-[1.75] text-foreground/90">{p.intro}</p>

        {p.sections.map((section) => (
          <section key={section.title} id={section.id} className="mt-9">
            <h2 className="text-[19px] font-medium tracking-[-0.015em] text-ink">{section.title}</h2>
            {section.items && (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.7] text-foreground/90 marker:text-accent">
                {section.items.map(([label, text]) => (
                  <li key={label}>
                    <strong className="font-medium text-ink">{label}:</strong> {text}
                  </li>
                ))}
              </ul>
            )}
            {section.body?.map((text) => (
              <p key={text} className="mt-3 text-[15px] leading-[1.75] text-foreground/90">
                {text}
              </p>
            ))}
          </section>
        ))}

        <section className="mt-9">
          <h2 className="text-[19px] font-medium tracking-[-0.015em] text-ink">{p.contactTitle}</h2>
          <p className="mt-3 text-[15px] leading-[1.75] text-foreground/90">
            {contact ? (
              <>
                {p.contactBody}{" "}
                <a href={`mailto:${contact}`} className="break-all font-medium text-accent underline underline-offset-4">
                  {contact}
                </a>
              </>
            ) : (
              p.contactMissing
            )}
          </p>
        </section>

        <p className="mt-12 border-t border-border pt-6 text-[13px]">
          <Link href={homePath(locale)} className="text-muted-foreground underline-offset-4 hover:text-ink hover:underline">
            {t.common.backToHome}
          </Link>
        </p>
      </main>
    </div>
  );
}

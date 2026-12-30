"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { homePath, pricingPath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";
import { PreferencesMenu } from "@/components/PreferencesMenu";
import { buttonClass } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { PlanGrid, RefundNote } from "./PlanGrid";

export function PricingView({ salesOpen, signedIn }: { salesOpen: boolean; signedIn: boolean }) {
  const { t, locale, setLocale } = useLocale();
  const p = t.pricing;
  const b = t.billing;
  const other = locale === "id" ? "en" : "id";

  return (
    <div className="min-h-dvh bg-background px-5 pb-16 pt-5 sm:px-8">
      <header className="mx-auto flex max-w-[1000px] items-center justify-between gap-4">
        <Link href={homePath(locale)} aria-label="RecordCraft">
          <Logo size={28} />
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <PreferencesMenu placement="down" align="right" />
          </span>
          <Link href={signedIn ? "/dashboard" : "/login"} className="inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground">
            {signedIn ? t.landing.nav.openDashboard : t.landing.nav.signIn}
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto mt-12 max-w-[1000px]">
        <h1 className="text-[34px] font-medium leading-tight tracking-[-0.035em] text-ink sm:text-[42px]">{p.title}</h1>
        <p className="mt-3 max-w-[640px] text-[15px] leading-[1.75] text-foreground/90">{p.intro}</p>

        <section className="mt-10">
          <h2 className="text-[22px] font-medium tracking-[-0.025em] text-ink">{b.plansTitle}</h2>
          <p className="mb-4 mt-1 text-[13px] text-muted-foreground">{b.plansDescription}</p>
          <PlanGrid
            free={
              <Link href={signedIn ? "/dashboard" : "/login"} className={buttonClass({ block: true })}>
                {signedIn ? t.landing.nav.openDashboard : p.startFree}
              </Link>
            }
            action={(_, name) =>
              salesOpen ? (
                <Link href="/billing" aria-label={`${b.buy}: ${name}`} className={buttonClass({ block: true })}>
                  {b.buy}
                </Link>
              ) : (
                <p className="text-[12.5px] text-muted-foreground">{b.soon}</p>
              )
            }
          />
          <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
            {!salesOpen && `${b.salesClosed} `}
            <RefundNote />
          </p>
        </section>

        <div className="mt-12 grid gap-10 md:grid-cols-3">
          <List title={p.includedTitle} items={p.included} />
          <List title={p.buyingTitle} items={p.buying} />
          <List title={p.quotaTitle} items={b.rules} />
        </div>
      </main>

      <footer className="mx-auto mt-14 flex max-w-[1000px] flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-[13px] text-muted-foreground">
        <Link href={homePath(locale)} className="underline-offset-4 hover:text-ink hover:underline">
          {t.common.backToHome}
        </Link>
        <Link href="/privacy" className="underline-offset-4 hover:text-ink hover:underline">
          {p.privacy}
        </Link>
        <Link href="/terms" className="underline-offset-4 hover:text-ink hover:underline">
          {p.terms}
        </Link>
        {/* A plain link, so crawlers find the other language; the cookie is set first to avoid being sent back. */}
        <a href={pricingPath(other)} hrefLang={other} lang={other} onClick={() => setLocale(other)} className="underline-offset-4 hover:text-ink hover:underline">
          {other === "id" ? "Bahasa Indonesia" : "English"}
        </a>
      </footer>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h2 className="text-[17px] font-medium tracking-[-0.015em] text-ink">{title}</h2>
      <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-foreground/85">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <Check className="mt-1 size-3.5 shrink-0 text-accent" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

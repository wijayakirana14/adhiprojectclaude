"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { homePath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";
import { PreferencesMenu } from "@/components/PreferencesMenu";
import { Logo } from "@/components/ui/Logo";

/** Centered card on the blueprint grid (login, magic-link confirmation). */
export function AuthLayout({ children, footer, steps }: { children: ReactNode; footer?: ReactNode; steps?: { current: number; total: number } }) {
  const { t, locale } = useLocale();
  return (
    <main id="main" className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-5 py-12">
      <span aria-hidden className="grid-field absolute inset-x-0 top-0 -z-10 h-[420px]" />

      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <PreferencesMenu placement="down" align="right" />
      </div>

      <div className="w-full max-w-[400px]">
        <Link href={homePath(locale)} className="mb-8 flex items-center justify-center" aria-label="RecordCraft">
          <Logo size={28} className="[&>span:last-child]:text-[19px]" />
        </Link>

        <div className="rounded-xl border border-border bg-surface p-6 shadow-soft sm:p-8">
          {steps && (
            <div className="mb-5 flex items-center gap-1.5" aria-hidden>
              {Array.from({ length: steps.total }, (_, i) => (
                <span key={i} className={cn("h-[3px] flex-1 rounded-full", steps.current > i ? "bg-accent" : "bg-border")} />
              ))}
            </div>
          )}
          {children}
        </div>

        {footer && <p className="mt-4 text-center text-[12px] leading-relaxed text-muted-foreground">{footer}</p>}

        <p className="mt-6 text-center text-[12px] text-muted-foreground">
          <Link href={homePath(locale)} className="underline-offset-4 hover:text-ink hover:underline">
            {t.common.backToHome}
          </Link>
        </p>
      </div>
    </main>
  );
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div>
      <h1 className="text-[22px] font-medium leading-tight tracking-[-0.025em] text-ink">{title}</h1>
      {children && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}

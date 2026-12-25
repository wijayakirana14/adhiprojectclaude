"use client";

import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { homePath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";
import { Logo } from "@/components/ui/Logo";

export default function NotFound() {
  const { t, locale } = useLocale();
  return (
    <main id="main" className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden px-5 text-center">
      <span aria-hidden className="grid-field absolute inset-x-0 top-0 -z-10 h-[420px]" />
      <Logo />
      <div className="max-w-[360px]">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <FileQuestion className="size-5" aria-hidden />
        </span>
        <h1 className="mt-3 text-[17px] font-semibold text-ink">{t.notFound.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.notFound.hint}</p>
        <Link href={homePath(locale)} className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {t.notFound.home}
        </Link>
      </div>
    </main>
  );
}

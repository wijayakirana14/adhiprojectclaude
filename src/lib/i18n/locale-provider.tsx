"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type Dictionary } from "./en";
import { id } from "./id";
import { LOCALE_COOKIE, type Locale } from "./config";

const dictionaries: Record<Locale, Dictionary> = { en, id };

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dictionary;
  formatDate: (value: string | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatRelative: (iso: string) => string;
  formatDuration: (seconds?: number | null) => string;
  formatNumber: (n: number) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

/** Replace "{name}" placeholders. */
export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}

/** The initial locale comes from a cookie read on the server, so the first paint is already in the right language. */
export function LocaleProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale === "id" ? "id" : "en";
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  const value = useMemo<LocaleContextValue>(() => {
    const t = dictionaries[locale];
    const intlLocale = locale === "id" ? "id-ID" : "en-US";
    const rtf = new Intl.RelativeTimeFormat(intlLocale, { numeric: "auto" });

    const formatDate = (input: string | Date, options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(intlLocale, options).format(typeof input === "string" ? new Date(input) : input);

    const formatRelative = (iso: string) => {
      const date = new Date(iso);
      const minutes = Math.round((Date.now() - date.getTime()) / 60000);
      if (minutes < 1) return t.dates.justNow;
      if (minutes < 60) return rtf.format(-minutes, "minute");
      const hours = Math.round(minutes / 60);
      if (hours < 24) return rtf.format(-hours, "hour");
      const days = Math.round(hours / 24);
      if (days < 7) return rtf.format(-days, "day");
      const sameYear = date.getFullYear() === new Date().getFullYear();
      return formatDate(date, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
    };

    const formatDuration = (seconds?: number | null) => {
      if (!seconds) return "";
      const m = Math.max(1, Math.round(seconds / 60));
      const h = Math.floor(m / 60);
      if (h > 0) return fill(t.duration.hoursMinutes, { hours: h, minutes: m % 60 });
      return fill(t.duration.minutes, { minutes: m });
    };

    const formatNumber = (n: number) => new Intl.NumberFormat(intlLocale).format(n);

    return { locale, setLocale, t, formatDate, formatRelative, formatDuration, formatNumber };
  }, [locale, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}

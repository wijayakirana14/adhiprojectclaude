export type Locale = "en" | "id";

export const LOCALE_COOKIE = "rc_locale";

/** English is the default (PRD §4); the toggle switches to Indonesian. */
export const DEFAULT_LOCALE: Locale = "en";

export function parseLocale(value: string | undefined | null): Locale {
  return value === "id" || value === "en" ? value : DEFAULT_LOCALE;
}

/** Set by the middleware when the address decides the language. */
export const LOCALE_HEADER = "x-rc-locale";

/** The landing page of each language. */
export const homePath = (locale: Locale) => (locale === "id" ? "/id" : "/");

/** The public price list of each language. */
export const pricingPath = (locale: Locale) => (locale === "id" ? "/id/harga" : "/pricing");

/** The same page in another language, or null when one address serves both. */
export function translatedPath(pathname: string, next: Locale): string | null {
  const path = [homePath, pricingPath].find((p) => pathname === p("en") || pathname === p("id"));
  return path ? path(next) : null;
}

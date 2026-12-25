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

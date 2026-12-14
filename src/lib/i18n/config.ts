export type Locale = "en" | "id";

export const LOCALE_COOKIE = "rc_locale";

/** English is the default (PRD §4); the toggle switches to Indonesian. */
export const DEFAULT_LOCALE: Locale = "en";

export function parseLocale(value: string | undefined | null): Locale {
  return value === "id" || value === "en" ? value : DEFAULT_LOCALE;
}

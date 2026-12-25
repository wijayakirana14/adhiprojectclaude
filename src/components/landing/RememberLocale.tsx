"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";

/** Keeps the language of the address when the visitor continues to sign-in and the app. */
export function RememberLocale({ locale }: { locale: Locale }) {
  const { setLocale } = useLocale();
  useEffect(() => setLocale(locale), [locale, setLocale]);
  return null;
}

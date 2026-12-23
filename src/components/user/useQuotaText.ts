"use client";

import { useCallback } from "react";
import { fill, useLocale } from "@/lib/i18n/locale-provider";

/** 600 -> "10 menit", 7200 -> "2 jam", 5400 -> "1 jam 30 menit". Rounds down, never promising more than is left. */
export function useQuotaText() {
  const { t } = useLocale();
  const q = t.billing.time;
  return useCallback(
    (seconds: number) => {
      const total = Math.floor(seconds / 60);
      const hours = Math.floor(total / 60);
      const minutes = total % 60;
      if (hours && minutes) return fill(q.hoursMinutes, { hours, minutes });
      return hours ? fill(q.hours, { hours }) : fill(q.minutes, { minutes });
    },
    [q],
  );
}

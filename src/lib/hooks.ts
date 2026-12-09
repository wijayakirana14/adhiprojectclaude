"use client";

import { useEffect, useRef } from "react";

/** Runs `fn` now and then every `ms` while `active`; skips overlapping calls. */
export function useInterval(fn: () => void | Promise<void>, ms: number, active: boolean) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        await ref.current();
      } finally {
        busy = false;
      }
    };
    const t = setInterval(tick, ms);
    return () => clearInterval(t);
  }, [ms, active]);
}

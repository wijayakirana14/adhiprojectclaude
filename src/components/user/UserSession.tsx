"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Me } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { useLocale } from "@/lib/i18n/locale-provider";
import { Spinner } from "@/components/ui/Spinner";

interface Ctx {
  me: Me;
  refreshMe: () => Promise<void>;
  /** Bumped whenever the note list should reload (e.g. after an upload). */
  historyVersion: number;
  bumpHistory: () => void;
  signOut: () => Promise<void>;
}

const SessionCtx = createContext<Ctx | null>(null);

export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("useSession outside <UserSessionProvider>");
  return c;
}

export function UserSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { t } = useLocale();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await api.me());
      setFailed(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace("/login");
      else setFailed(true);
    }
  }, [router]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      router.replace("/login");
    }
  }, [router]);

  const bumpHistory = useCallback(() => setHistoryVersion((v) => v + 1), []);

  if (!me) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground" role="status">
        {failed ? (
          <span>
            {t.common.serverUnreachable}{" "}
            <button type="button" className="font-medium text-ink underline underline-offset-4" onClick={() => void refreshMe()}>
              {t.common.tryAgain}
            </button>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Spinner /> {t.common.loading}
          </span>
        )}
      </div>
    );
  }

  return <SessionCtx.Provider value={{ me, refreshMe, historyVersion, bumpHistory, signOut }}>{children}</SessionCtx.Provider>;
}

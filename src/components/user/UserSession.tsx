"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Me } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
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

  if (!me) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-subtle" role="status">
        {failed ? (
          <span>
            Can&apos;t reach the server.{" "}
            <button type="button" className="cursor-pointer font-medium text-accent" onClick={() => void refreshMe()}>
              Try again
            </button>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Spinner /> Loading…
          </span>
        )}
      </div>
    );
  }

  return (
    <SessionCtx.Provider
      value={{ me, refreshMe, historyVersion, bumpHistory: () => setHistoryVersion((v) => v + 1), signOut }}
    >
      {children}
    </SessionCtx.Provider>
  );
}

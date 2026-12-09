"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/endpoints";
import { Button, ButtonLink } from "@/components/ui/Button";
import { AuthCard, AuthHeading, IconTile } from "@/components/user/AuthCard";

type State = "ready" | "verifying" | "invalid";

/** The token lives in the URL fragment (#token=…) so it never reaches server logs,
 *  and nothing is consumed until the user clicks — email scanners can't burn it. */
export function VerifyLink() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<State>("ready");

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!t) setState("invalid");
    setToken(t);
  }, []);

  const confirm = async () => {
    if (!token) return;
    setState("verifying");
    try {
      await api.verifyLink(token);
      history.replaceState(null, "", window.location.pathname);
      router.replace("/dashboard");
    } catch {
      setState("invalid");
    }
  };

  return (
    <AuthCard>
      {state === "invalid" ? (
        <div className="flex flex-col gap-4">
          <IconTile tone="error">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7.5v5.5M12 16.5v.01" />
            </svg>
          </IconTile>
          <AuthHeading title="This link can't be used">It has expired or was already used. Sign-in links work once, for 10 minutes.</AuthHeading>
          <ButtonLink href="/login" size="lg" block>
            Request new code
          </ButtonLink>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <AuthHeading title="Confirm sign-in">You opened a sign-in link. Continue to finish signing in on this device.</AuthHeading>
          <Button size="lg" block loading={state === "verifying"} onClick={() => void confirm()} disabled={!token}>
            {state === "verifying" ? "Signing you in…" : "Sign in"}
          </Button>
          <p className="text-[13px] leading-normal text-subtle">
            Didn&apos;t request this? You can close this page — nothing happens until you continue.
          </p>
        </div>
      )}
    </AuthCard>
  );
}

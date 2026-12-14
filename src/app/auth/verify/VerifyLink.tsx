"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LinkIcon, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api/endpoints";
import { useLocale } from "@/lib/i18n/locale-provider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { AuthHeading, AuthLayout } from "@/components/user/AuthLayout";

type State = "ready" | "verifying" | "invalid";

/** The token lives in the URL fragment (#token=…) so it never reaches server logs,
 *  and nothing is consumed until the user clicks — email scanners can't burn it. */
export function VerifyLink() {
  const router = useRouter();
  const { t } = useLocale();
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<State>("ready");

  useEffect(() => {
    const tk = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!tk) setState("invalid");
    setToken(tk);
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
    <AuthLayout>
      {state === "invalid" ? (
        <div className="flex flex-col gap-4">
          <span className="grid size-10 place-items-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="size-5" aria-hidden />
          </span>
          <AuthHeading title={t.verify.invalidTitle}>{t.verify.invalidHint}</AuthHeading>
          <ButtonLink href="/login" size="lg" block>
            {t.verify.requestNew}
          </ButtonLink>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent">
            <LinkIcon className="size-5" aria-hidden />
          </span>
          <AuthHeading title={t.verify.title}>{t.verify.hint}</AuthHeading>
          <Button size="lg" block loading={state === "verifying"} onClick={() => void confirm()} disabled={!token}>
            {state === "verifying" ? t.verify.verifying : t.verify.button}
          </Button>
          <p className="text-[12px] leading-relaxed text-muted-foreground">{t.verify.notYou}</p>
        </div>
      )}
    </AuthLayout>
  );
}

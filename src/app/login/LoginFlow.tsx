"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/endpoints";
import { ApiError, MOCK_API } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Spinner } from "@/components/ui/Spinner";
import { IconMail } from "@/components/ui/Icons";
import { AuthCard, AuthHeading, IconTile } from "@/components/user/AuthCard";
import { OtpInput } from "@/components/user/OtpInput";

const COOLDOWN_S = 60;
type Step = "loading" | "notReady" | "email" | "code";

export function LoginFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("loading");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [codeError, setCodeError] = useState<{ kind: "wrong" | "expired"; text: string } | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    api
      .publicStatus()
      .then((s) => setStep(s.emailReady ? "email" : "notReady"))
      .catch(() => setStep("email"));
  }, []);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  const remaining = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  const sendCode = async () => {
    setSending(true);
    setSendError(null);
    try {
      await api.requestLogin(email.trim().toLowerCase());
      setCode("");
      setCodeError(null);
      setCooldownUntil(Date.now() + COOLDOWN_S * 1000);
      setNow(Date.now());
      setStep("code");
    } catch (e) {
      if (e instanceof ApiError && e.code === "EMAIL_NOT_CONFIGURED") setStep("notReady");
      else if (e instanceof ApiError && e.code === "RESEND_COOLDOWN") setSendError("Please wait a minute before requesting another code.");
      else setSendError("We couldn't send the email. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  const verify = useCallback(
    async (value: string) => {
      if (value.length !== 6 || verifying) return;
      setVerifying(true);
      setCodeError(null);
      try {
        await api.verifyOtp(email.trim().toLowerCase(), value);
        router.replace("/dashboard");
      } catch (e) {
        if (e instanceof ApiError && e.code === "INVALID_CODE") {
          const left = e.attemptsLeft;
          setCodeError({
            kind: "wrong",
            text: `That code isn't right.${left !== undefined ? ` You have ${left} attempt${left === 1 ? "" : "s"} left.` : ""}`,
          });
        } else if (e instanceof ApiError && (e.code === "CODE_EXPIRED" || e.status === 410)) {
          setCodeError({ kind: "expired", text: "This code has expired or was already used. Request a new one to continue." });
        } else {
          setCodeError({ kind: "wrong", text: "Something went wrong. Please try again." });
        }
        setVerifying(false);
      }
    },
    [email, router, verifying],
  );

  const expired = codeError?.kind === "expired";

  return (
    <AuthCard footer="Codes expire after 10 minutes and can be used once.">
      {step === "loading" && (
        <div className="flex items-center gap-2 py-6 text-sm text-subtle" role="status">
          <Spinner /> Loading…
        </div>
      )}

      {step === "notReady" && (
        <div className="flex flex-col gap-4">
          <IconTile tone="warn">
            <IconMail size={22} />
          </IconTile>
          <AuthHeading title="Sign-in isn't available yet">
            Email delivery hasn&apos;t been set up for this service, so we can&apos;t send sign-in codes. Please try again later.
          </AuthHeading>
        </div>
      )}

      {step === "email" && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
        >
          <AuthHeading title="Sign in">We&apos;ll email you a sign-in link and a 6-digit code. No password needed.</AuthHeading>
          {sendError && <Alert>{sendError}</Alert>}
          <Field id="email" label="Email">
            <Input
              id="email"
              type="email"
              size="lg"
              required
              autoComplete="email"
              autoFocus
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Button type="submit" size="lg" block loading={sending}>
            {sending ? "Sending…" : "Send code"}
          </Button>
        </form>
      )}

      {step === "code" && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void verify(code);
          }}
        >
          <AuthHeading title="Check your email">
            We sent a sign-in link and a 6-digit code to <strong className="font-medium text-ink">{email}</strong>. Click the link,
            or enter the code below.
          </AuthHeading>
          {MOCK_API && <p className="-mt-2 text-[13px] text-subtle">Demo mode: the code is 123456.</p>}
          {codeError && <Alert icon={false}>{codeError.text}</Alert>}
          <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} invalid={codeError?.kind === "wrong"} disabled={expired || verifying} />
          {expired ? (
            <Button size="lg" block loading={sending} disabled={remaining > 0} onClick={() => void sendCode()}>
              {remaining > 0 ? `Request new code in 0:${String(remaining).padStart(2, "0")}` : "Request new code"}
            </Button>
          ) : (
            <Button type="submit" size="lg" block loading={verifying} disabled={code.length !== 6}>
              {verifying ? "Signing in…" : "Sign in"}
            </Button>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <button
              type="button"
              disabled={remaining > 0 || sending}
              onClick={() => void sendCode()}
              className="min-h-11 cursor-pointer py-2.5 text-sm font-medium text-accent hover:text-accent-hover disabled:cursor-default disabled:font-normal disabled:text-subtle"
            >
              {remaining > 0 ? `Resend code in 0:${String(remaining).padStart(2, "0")}` : "Resend code"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setCodeError(null);
              }}
              className="min-h-11 cursor-pointer py-2.5 font-medium text-accent hover:text-accent-hover"
            >
              Use a different email
            </button>
          </div>
        </form>
      )}
    </AuthCard>
  );
}

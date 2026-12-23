"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Mail, MailWarning } from "lucide-react";
import { api } from "@/lib/api/endpoints";
import { ApiError, MOCK_API } from "@/lib/api/client";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { GoogleIcon } from "@/components/ui/GoogleIcon";
import { Spinner } from "@/components/ui/Spinner";
import { AuthHeading, AuthLayout } from "@/components/user/AuthLayout";
import { OtpInput } from "@/components/user/OtpInput";

const COOLDOWN_S = 60;
type Step = "loading" | "notReady" | "email" | "code";

const clock = (s: number) => `0:${String(s).padStart(2, "0")}`;

export function LoginFlow() {
  const router = useRouter();
  const { t } = useLocale();
  const [step, setStep] = useState<Step>("loading");
  const [emailReady, setEmailReady] = useState(true);
  const [googleReady, setGoogleReady] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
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
      .then((s) => {
        setEmailReady(s.emailReady);
        setGoogleReady(s.googleReady);
        setStep(s.emailReady || s.googleReady ? "email" : "notReady");
      })
      .catch(() => setStep("email"));
  }, []);

  // The Google callback reports problems as /login?error=…; read once, then clean the address bar.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (!code) return;
    setGoogleError(code);
    history.replaceState(null, "", window.location.pathname);
  }, []);

  // Coming back with the browser's Back button can restore the page with the button still busy.
  useEffect(() => {
    const reset = () => setGoogleBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const continueWithGoogle = async () => {
    setGoogleBusy(true);
    setGoogleError(null);
    if (!MOCK_API) {
      window.location.assign("/api/auth/google");
      return;
    }
    await api.googleDemo();
    router.replace("/dashboard");
  };

  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  const remaining = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  const sendCode = async () => {
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      setEmailError(t.login.invalidEmail);
      return;
    }
    setEmailError(null);
    setSending(true);
    setSendError(null);
    setGoogleError(null);
    try {
      await api.requestLogin(clean);
      setCode("");
      setCodeError(null);
      setCooldownUntil(Date.now() + COOLDOWN_S * 1000);
      setNow(Date.now());
      setStep("code");
    } catch (e) {
      if (e instanceof ApiError && e.code === "EMAIL_NOT_CONFIGURED") {
        setEmailReady(false);
        if (!googleReady) setStep("notReady");
      }
      else if (e instanceof ApiError && e.code === "RESEND_COOLDOWN") setSendError(t.login.cooldown);
      else setSendError(t.login.sendFailed);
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
          const suffix = left === undefined ? "" : ` ${left === 1 ? t.login.attemptLeft : fill(t.login.attemptsLeft, { count: left })}`;
          setCodeError({ kind: "wrong", text: `${t.login.wrongCode}${suffix}` });
        } else if (e instanceof ApiError && (e.code === "CODE_EXPIRED" || e.status === 410)) {
          setCodeError({ kind: "expired", text: t.login.expired });
        } else {
          setCodeError({ kind: "wrong", text: t.login.genericError });
        }
        setVerifying(false);
      }
    },
    [email, router, verifying, t],
  );

  const expired = codeError?.kind === "expired";
  const googleErrorText =
    googleError === "google_cancelled" ? t.login.googleCancelled : googleError === "google_unverified" ? t.login.googleUnverified : t.login.googleFailed;
  const [hintBefore, hintAfter] = t.login.codeStageHint.split("{email}");

  return (
    <AuthLayout footer={step === "code" ? t.login.footer : undefined} steps={step === "email" || step === "code" ? { current: step === "email" ? 1 : 2, total: 2 } : undefined}>
      {step === "loading" && (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
          <Spinner /> {t.common.loading}
        </div>
      )}

      {step === "notReady" && (
        <div className="flex flex-col gap-4">
          <span className="grid size-10 place-items-center rounded-full bg-processing/10 text-processing-ink">
            <MailWarning className="size-5" aria-hidden />
          </span>
          <AuthHeading title={t.login.notReadyTitle}>{t.login.notReadyHint}</AuthHeading>
        </div>
      )}

      {step === "email" && (
        <>
          <AuthHeading title={t.login.emailStageTitle}>
            {!googleReady ? t.login.emailStageHint : emailReady ? t.login.chooseHint : t.login.googleOnlyHint}
          </AuthHeading>

          {googleError && <Alert className="mt-5">{googleErrorText}</Alert>}

          {googleReady && (
            <Button variant="secondary" size="lg" block className="mt-6" loading={googleBusy} onClick={() => void continueWithGoogle()}>
              {!googleBusy && <GoogleIcon className="size-[18px]" />}
              {googleBusy ? t.login.googleOpening : t.login.google}
            </Button>
          )}

          {googleReady && emailReady && (
            <div className="mt-5 flex items-center gap-3 text-[12px] text-muted-foreground">
              <span aria-hidden className="h-px flex-1 bg-border" />
              {t.login.or}
              <span aria-hidden className="h-px flex-1 bg-border" />
            </div>
          )}
        </>
      )}

      {step === "email" && emailReady && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
        >
          {sendError && <Alert className="mt-5">{sendError}</Alert>}

          <div className={googleReady ? "mt-4" : "mt-6"}>
            <label htmlFor="email" className="text-sm font-medium text-ink">
              {t.login.emailLabel}
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                placeholder={t.login.emailPlaceholder}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                aria-invalid={!!emailError}
                aria-describedby={emailError ? "email-error" : undefined}
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground/70 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 aria-[invalid=true]:border-danger"
              />
            </div>
            {emailError && (
              <p id="email-error" className="mt-1.5 text-[13px] text-danger">
                {emailError}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" block className="mt-5" loading={sending}>
            {sending ? (
              t.login.sending
            ) : (
              <>
                {t.login.sendCode} <ArrowRight className="size-4" aria-hidden />
              </>
            )}
          </Button>
        </form>
      )}

      {step === "code" && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void verify(code);
          }}
        >
          <AuthHeading title={t.login.codeStageTitle}>
            {hintBefore}
            <strong className="font-medium text-ink">{email.trim().toLowerCase()}</strong>
            {hintAfter}
          </AuthHeading>

          <button
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              setCodeError(null);
            }}
            className="mt-1 inline-flex min-h-8 items-center gap-1 text-[13px] font-medium text-accent underline-offset-4 hover:underline"
          >
            <ArrowLeft className="size-3" aria-hidden /> {t.login.changeEmail}
          </button>

          {MOCK_API && <p className="mt-3 rounded-md border border-accent/25 bg-accent-soft/60 px-3 py-2 text-[12px] text-ink/80">{t.login.demoHint}</p>}

          <div className="mt-5">
            <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} invalid={codeError?.kind === "wrong"} disabled={expired || verifying} />
          </div>

          {codeError && (
            <Alert className="mt-3" icon={false}>
              {codeError.text}
            </Alert>
          )}

          {expired ? (
            <Button size="lg" block className="mt-5" loading={sending} disabled={remaining > 0} onClick={() => void sendCode()}>
              {remaining > 0 ? fill(t.login.requestNewIn, { time: clock(remaining) }) : t.login.requestNew}
            </Button>
          ) : (
            <Button type="submit" size="lg" block className="mt-5" loading={verifying} disabled={code.length !== 6}>
              {verifying ? t.login.signingIn : t.login.signIn}
            </Button>
          )}

          {!expired && (
            <p className="mt-4 flex items-center justify-end text-[12px] text-muted-foreground">
              {remaining > 0 ? (
                <span className="tabular">{fill(t.login.resendIn, { time: clock(remaining) })}</span>
              ) : (
                <button
                  type="button"
                  disabled={sending}
                  className="min-h-8 font-medium text-accent underline-offset-4 hover:underline disabled:opacity-60"
                  onClick={() => void sendCode()}
                >
                  {t.login.resend}
                </button>
              )}
            </p>
          )}
        </form>
      )}
    </AuthLayout>
  );
}

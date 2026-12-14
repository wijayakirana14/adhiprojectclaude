"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/endpoints";
import { ApiError, MOCK_API } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Logo } from "@/components/ui/Logo";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.adminLogin(email.trim().toLowerCase(), password);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof ApiError && err.code === "INVALID_CREDENTIALS" ? "Email or password is incorrect." : "Couldn't sign in. Please try again.");
      setBusy(false);
    }
  };

  const invalid = error !== null;

  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-night px-4 py-12">
      <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-[22px] rounded-xl bg-surface px-6 py-9 motion-safe:animate-enter sm:px-8">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="ml-auto rounded-md bg-primary px-2 py-1 text-[12px] font-medium text-primary-foreground">Admin</span>
        </div>
        <h1 className="text-[22px] font-medium tracking-[-0.025em] text-ink">Admin sign in</h1>
        {error && <Alert icon={false}>{error}</Alert>}
        <Field id="aemail" label="Email">
          <Input id="aemail" type="email" size="lg" required autoComplete="username" autoFocus value={email} aria-invalid={invalid || undefined} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="apass" label="Password">
          <Input
            id="apass"
            type="password"
            size="lg"
            required
            autoComplete="current-password"
            value={password}
            aria-invalid={invalid || undefined}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="dark" size="lg" block loading={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        {MOCK_API && <p className="-mt-2 text-[13px] text-subtle">Demo mode: admin@example.com with any password of 12+ characters.</p>}
      </form>
      <p className="mt-5 text-center text-[13px] text-night-muted">For the deployment operator. End users sign in at /login.</p>
    </main>
  );
}

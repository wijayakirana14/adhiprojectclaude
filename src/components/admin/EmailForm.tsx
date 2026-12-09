"use client";

import { useState } from "react";
import type { EmailConfigView } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Badge } from "@/components/ui/StatusPill";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EmailForm({ stored, onSaved }: { stored: EmailConfigView | null; onSaved: (c: EmailConfigView) => void }) {
  const [apiKey, setApiKey] = useState("");
  const [senderName, setSenderName] = useState(stored?.senderName ?? "");
  const [senderEmail, setSenderEmail] = useState(stored?.senderEmail ?? "");
  const [errors, setErrors] = useState<{ apiKey?: string; senderName?: string; senderEmail?: string; to?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [to, setTo] = useState("");
  const [sending, setSending] = useState(false);
  const [testMsg, setTestMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {};
    if (!stored && !apiKey.trim()) er.apiKey = "An API key is required.";
    if (!senderName.trim()) er.senderName = "Enter a sender name.";
    if (!EMAIL_RE.test(senderEmail.trim())) er.senderEmail = "Enter a valid email address.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const { config } = await api.saveEmailConfig({
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
      });
      onSaved(config);
      setApiKey("");
      setSaveMsg({ tone: "ok", text: "Saved. Sign-in emails use these settings right away." });
    } catch (err) {
      if (err instanceof ApiError && err.code === "API_KEY_REQUIRED") setErrors({ apiKey: err.message });
      else setSaveMsg({ tone: "err", text: "Couldn't save. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(to.trim())) {
      setErrors((x) => ({ ...x, to: "Enter the address to send the test to." }));
      return;
    }
    setSending(true);
    setTestMsg(null);
    try {
      const r = await api.sendTestEmail(to.trim());
      setTestMsg({
        tone: "ok",
        text: `Accepted by Resend${r.providerMessageId ? ` (${r.providerMessageId})` : ""}. Check the inbox, then the Email log.`,
      });
    } catch (err) {
      setTestMsg({
        tone: "err",
        text:
          err instanceof ApiError && err.code === "EMAIL_NOT_CONFIGURED"
            ? "Save a Resend configuration first."
            : `Resend rejected the message${err instanceof ApiError && err.message ? `: ${err.message}` : "."}`,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-labelledby="resend" className="flex max-w-[840px] flex-col gap-[22px] rounded-[20px] border border-line bg-surface p-5 sm:p-7">
      <form onSubmit={save} noValidate className="flex flex-col gap-[22px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="resend" className="text-[19px] font-medium">
              Email — Resend
            </h2>
            <p className="text-sm text-subtle">Sends sign-in codes and result notifications. Required before users can sign in.</p>
          </div>
          <Badge tone={stored ? "ok" : "warn"}>{stored ? "Configured" : "Not configured"}</Badge>
        </div>
        <div className="grid grid-cols-1 gap-[18px] md:grid-cols-3">
          <Field id="rkey" label="API key" error={errors.apiKey} help={stored ? "Leave empty to keep the stored key." : "Stored encrypted."}>
            <Input
              id="rkey"
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              placeholder={stored?.apiKeyMask ?? "Paste API key"}
              value={apiKey}
              aria-invalid={!!errors.apiKey || undefined}
              onChange={(e) => {
                setApiKey(e.target.value);
                setErrors((x) => ({ ...x, apiKey: undefined }));
              }}
            />
          </Field>
          <Field id="rname" label="Sender name" error={errors.senderName}>
            <Input
              id="rname"
              placeholder="AI Notetaker"
              value={senderName}
              aria-invalid={!!errors.senderName || undefined}
              onChange={(e) => {
                setSenderName(e.target.value);
                setErrors((x) => ({ ...x, senderName: undefined }));
              }}
            />
          </Field>
          <Field id="rmail" label="Sender email" error={errors.senderEmail} help="Must be on a domain verified in Resend.">
            <Input
              id="rmail"
              type="email"
              placeholder="notes@yourdomain.com"
              value={senderEmail}
              aria-invalid={!!errors.senderEmail || undefined}
              onChange={(e) => {
                setSenderEmail(e.target.value);
                setErrors((x) => ({ ...x, senderEmail: undefined }));
              }}
            />
          </Field>
        </div>
        {saveMsg && (
          <Alert tone={saveMsg.tone === "ok" ? "success" : "error"} icon={false}>
            {saveMsg.text}
          </Alert>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="dark" className="px-5" loading={saving}>
            Save
          </Button>
        </div>
      </form>

      <form onSubmit={sendTest} noValidate className="flex flex-col gap-2.5 border-t border-line pt-5">
        <label htmlFor="rto" className="text-sm font-medium">
          Send test email
        </label>
        <div className="flex flex-wrap gap-2.5">
          <Input
            id="rto"
            type="email"
            placeholder="you@yourdomain.com"
            className="flex-[1_1_260px]"
            value={to}
            disabled={!stored}
            aria-invalid={!!errors.to || undefined}
            aria-describedby="rto-msg"
            onChange={(e) => {
              setTo(e.target.value);
              setErrors((x) => ({ ...x, to: undefined }));
            }}
          />
          <Button type="submit" variant="secondary" loading={sending} disabled={!stored} className="max-sm:w-full">
            {sending ? "Sending…" : "Send test"}
          </Button>
        </div>
        <div id="rto-msg">
          {errors.to && <span className="text-[13px] text-err-pill">{errors.to}</span>}
          {!stored && <span className="text-[13px] text-subtle">Save a Resend configuration first.</span>}
          {testMsg && (
            <span role={testMsg.tone === "ok" ? "status" : "alert"} className={`text-sm ${testMsg.tone === "ok" ? "text-ok-ink" : "text-err-pill"}`}>
              {testMsg.text}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}

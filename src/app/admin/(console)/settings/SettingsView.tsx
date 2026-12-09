"use client";

import { useEffect, useState } from "react";
import type { AiConfigResponse, EmailConfigView } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { PageHead } from "@/components/admin/AdminShell";
import { EmailForm } from "@/components/admin/EmailForm";
import { ProviderForm } from "@/components/admin/ProviderForm";
import { LoadingRow } from "@/components/admin/Table";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";

export function SettingsView() {
  const [ai, setAi] = useState<AiConfigResponse | null>(null);
  const [email, setEmail] = useState<EmailConfigView | null | undefined>(undefined);
  const [addingFallback, setAddingFallback] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([api.getAiConfig(), api.getEmailConfig()])
      .then(([a, e]) => {
        setAi(a);
        setEmail(e);
      })
      .catch(() => setError(true));
  }, []);

  return (
    <>
      <PageHead title="Settings">
        Changes apply to the next job and the next sign-in — no restart needed. API keys are stored encrypted and never shown again.
      </PageHead>

      {error && <Alert>Couldn&apos;t load settings. Refresh the page to try again.</Alert>}
      {!error && (ai === null || email === undefined) && <LoadingRow label="Loading settings…" />}

      {ai && email !== undefined && (
        <div className="flex flex-col gap-7">
          <ProviderForm role="primary" stored={ai.primary} onSaved={(c) => setAi((a) => (a ? { ...a, primary: c } : a))} />

          {ai.fallback || addingFallback ? (
            <ProviderForm
              key={ai.fallback ? "stored" : "new"}
              role="fallback"
              stored={ai.fallback}
              onSaved={(c) => setAi((a) => (a ? { ...a, fallback: c } : a))}
              onRemoved={() => {
                setAi((a) => (a ? { ...a, fallback: null } : a));
                setAddingFallback(false);
              }}
              onCancel={() => setAddingFallback(false)}
            />
          ) : (
            <section
              aria-labelledby="ai-fallback"
              className="flex max-w-[840px] flex-wrap items-center justify-between gap-4 rounded-[20px] border border-dashed border-line-strong bg-surface px-5 py-6 sm:px-7"
            >
              <div className="flex flex-[1_1_360px] flex-col gap-1">
                <h2 id="ai-fallback" className="text-[19px] font-medium">
                  AI provider — fallback <span className="text-[13px] font-medium text-subtle">Optional</span>
                </h2>
                <p className="text-sm leading-normal text-subtle">
                  Used only when the primary times out, is rate-limited or returns a server error. Same fields as the primary.
                </p>
              </div>
              <Button variant="secondary" onClick={() => setAddingFallback(true)} className="max-sm:w-full">
                Add fallback provider
              </Button>
            </section>
          )}

          <EmailForm stored={email} onSaved={setEmail} />
        </div>
      )}
    </>
  );
}

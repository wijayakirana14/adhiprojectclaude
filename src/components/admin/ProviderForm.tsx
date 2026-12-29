"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { AiProviderConfigView, FetchModelsResult, TestConnectionResult } from "@/shared/contracts/api";
import { api, waitForTask } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { IconRetry } from "@/components/ui/Icons";
import { Badge } from "@/components/ui/StatusPill";
import { cx } from "@/components/ui/cx";

type Role = "primary" | "fallback";

interface Form {
  baseUrl: string;
  apiKey: string;
  transcriptionModel: string;
  textModel: string;
  separateText: boolean;
  textBaseUrl: string;
  textApiKey: string;
  pricePerAudioMinuteUsd: string;
  pricePer1mInputTokensUsd: string;
  pricePer1mOutputTokensUsd: string;
}

const fromStored = (c: AiProviderConfigView | null): Form => ({
  baseUrl: c?.baseUrl ?? "",
  apiKey: "",
  transcriptionModel: c?.transcriptionModel ?? "",
  textModel: c?.textModel ?? "",
  separateText: !!c?.textBaseUrl,
  textBaseUrl: c?.textBaseUrl ?? "",
  textApiKey: "",
  pricePerAudioMinuteUsd: c?.pricePerAudioMinuteUsd ?? "",
  pricePer1mInputTokensUsd: c?.pricePer1mInputTokensUsd ?? "",
  pricePer1mOutputTokensUsd: c?.pricePer1mOutputTokensUsd ?? "",
});

type Service = "main" | "text";
type TestState = { kind: "idle" } | { kind: "testing" } | { kind: "done"; result: TestConnectionResult } | { kind: "error"; message: string };
type Errors = Partial<Record<keyof Form, string>>;

const URL_HELP = "Enter a full URL, e.g. https://api.openai.com/v1";

function isUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

const isRate = (v: string) => v === "" || (/^\d+(\.\d+)?$/.test(v) && Number(v) >= 0);

export function ProviderForm({
  role,
  stored,
  onSaved,
  onRemoved,
  onCancel,
}: {
  role: Role;
  stored: AiProviderConfigView | null;
  onSaved: (c: AiProviderConfigView) => void;
  onRemoved?: () => void;
  onCancel?: () => void;
}) {
  const uid = useId();
  const [form, setForm] = useState<Form>(() => fromStored(stored));
  const [errors, setErrors] = useState<Errors>({});
  const [models, setModels] = useState<Record<Service, string[]>>({ main: [], text: [] });
  const [modelsMsg, setModelsMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [fetching, setFetching] = useState<Service | null>(null);
  const [test, setTest] = useState<TestState>({ kind: "idle" });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setSaveMsg(null);
  };

  const baseUrlChanged = !!stored && form.baseUrl.trim() !== stored.baseUrl;
  const keyNeeded = !stored || baseUrlChanged;

  const storedTextUrl = stored?.textBaseUrl ?? null;
  const textUrlChanged = !!storedTextUrl && form.textBaseUrl.trim() !== storedTextUrl;
  const textKeyNeeded = !storedTextUrl || textUrlChanged;

  const mainErrors = (): Errors => {
    const e: Errors = {};
    if (!isUrl(form.baseUrl.trim())) e.baseUrl = URL_HELP;
    if (keyNeeded && !form.apiKey.trim()) e.apiKey = stored ? "The base URL changed, so enter the API key again." : "An API key is required.";
    return e;
  };
  const textErrors = (): Errors => {
    const e: Errors = {};
    if (!form.separateText) return e;
    if (!isUrl(form.textBaseUrl.trim())) e.textBaseUrl = URL_HELP;
    if (textKeyNeeded && !form.textApiKey.trim()) e.textApiKey = storedTextUrl ? "The base URL changed, so enter the API key again." : "An API key is required.";
    return e;
  };
  const valid = (e: Errors) => {
    if (!Object.keys(e).length) return true;
    setErrors((x) => ({ ...x, ...e }));
    return false;
  };

  /** Only what the admin typed: the server decides whether a stored key may be used. */
  const mainCredentials = () => ({ baseUrl: form.baseUrl.trim(), ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}) });
  const textCredentials = () =>
    form.separateText
      ? { textBaseUrl: form.textBaseUrl.trim(), ...(form.textApiKey.trim() ? { textApiKey: form.textApiKey.trim() } : {}) }
      : { textBaseUrl: null };

  const fetchModels = async (service: Service) => {
    if (!valid(service === "main" ? mainErrors() : textErrors())) return;
    const c =
      service === "main"
        ? mainCredentials()
        : { baseUrl: form.textBaseUrl.trim(), ...(form.textApiKey.trim() ? { apiKey: form.textApiKey.trim() } : {}) };
    setFetching(service);
    setModelsMsg(null);
    abort.current = new AbortController();
    try {
      const { taskId } = await api.fetchModels(role, { ...c, service });
      const r = await waitForTask<FetchModelsResult>(taskId, abort.current.signal);
      setModels((m) => ({ ...m, [service]: r.models }));
      setModelsMsg(
        r.models.length
          ? { tone: "ok", text: `Found ${r.models.length} models. Pick one from the suggestions or keep typing.` }
          : { tone: "err", text: "The provider didn't list any models. Type the model names instead." },
      );
    } catch (e) {
      setModelsMsg({ tone: "err", text: `${e instanceof Error ? e.message : "Couldn't fetch models."} You can still type a model name.` });
    } finally {
      setFetching(null);
    }
  };

  const runTest = async () => {
    if (!valid({ ...mainErrors(), ...textErrors() })) return;
    setTest({ kind: "testing" });
    abort.current = new AbortController();
    try {
      const { taskId } = await api.testAi(role, {
        ...mainCredentials(),
        ...textCredentials(),
        transcriptionModel: form.transcriptionModel.trim() || undefined,
        textModel: form.textModel.trim() || undefined,
      });
      setTest({ kind: "done", result: await waitForTask<TestConnectionResult>(taskId, abort.current.signal) });
    } catch (e) {
      setTest({ kind: "error", message: e instanceof Error ? e.message : "The test couldn't run." });
    }
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e: Errors = { ...mainErrors(), ...textErrors() };
    if (!form.transcriptionModel.trim()) e.transcriptionModel = "Pick or type a transcription model.";
    if (!form.textModel.trim()) e.textModel = "Pick or type a text model.";
    for (const k of ["pricePerAudioMinuteUsd", "pricePer1mInputTokensUsd", "pricePer1mOutputTokensUsd"] as const)
      if (!isRate(form[k].trim())) e[k] = "Use a number like 0.006";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    setSaveMsg(null);
    try {
      const rate = (v: string) => (v.trim() === "" ? null : v.trim());
      const { config } = await api.saveAiConfig(role, {
        ...mainCredentials(),
        ...textCredentials(),
        transcriptionModel: form.transcriptionModel.trim(),
        textModel: form.textModel.trim(),
        pricePerAudioMinuteUsd: rate(form.pricePerAudioMinuteUsd),
        pricePer1mInputTokensUsd: rate(form.pricePer1mInputTokensUsd),
        pricePer1mOutputTokensUsd: rate(form.pricePer1mOutputTokensUsd),
      });
      onSaved(config);
      setForm(fromStored(config));
      setSaveMsg({ tone: "ok", text: "Saved. The next job uses these settings." });
    } catch (err) {
      if (err instanceof ApiError && err.code === "API_KEY_REQUIRED") setErrors({ apiKey: err.message });
      else if (err instanceof ApiError && err.code === "TEXT_API_KEY_REQUIRED") setErrors({ textApiKey: err.message });
      else setSaveMsg({ tone: "err", text: err instanceof ApiError ? err.message : "Couldn't save. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      await api.deleteFallback();
      onRemoved?.();
    } catch {
      setSaveMsg({ tone: "err", text: "Couldn't remove the fallback. Try again." });
      setRemoving(false);
      setConfirmRemove(false);
    }
  };

  const f = (k: string) => `${uid}-${k}`;
  const testing = test.kind === "testing";
  const listId = f("models");
  const textListId = f("text-models");
  const hasRates = !!(stored?.pricePerAudioMinuteUsd || stored?.pricePer1mInputTokensUsd || stored?.pricePer1mOutputTokensUsd);
  const headingId = `ai-${role}`;

  return (
    <section aria-labelledby={headingId} className="max-w-[840px] rounded-xl border border-line bg-surface p-5 sm:p-7">
      <form onSubmit={save} noValidate className="flex flex-col gap-[22px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={headingId} className="text-[19px] font-medium">
              AI provider — {role}
              {role === "fallback" && <span className="ml-1.5 text-[13px] font-medium text-subtle">Optional</span>}
            </h2>
            <p className="text-sm text-subtle">
              {role === "primary"
                ? "Any OpenAI-compatible API. Required before users can upload."
                : "Used only when the primary times out, is rate-limited or returns a server error."}
            </p>
          </div>
          <Badge tone={stored ? "ok" : "warn"}>{stored ? "Configured" : "Not configured"}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
          <Field id={f("baseUrl")} label="Base URL" error={errors.baseUrl}>
            <Input
              id={f("baseUrl")}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://api.openai.com/v1"
              value={form.baseUrl}
              aria-invalid={!!errors.baseUrl || undefined}
              onChange={(e) => set("baseUrl", e.target.value)}
            />
          </Field>
          <Field
            id={f("apiKey")}
            label="API key"
            error={errors.apiKey}
            help={
              stored
                ? baseUrlChanged
                  ? "The base URL changed: enter the key again so the stored key is never sent to a new host."
                  : "Leave empty to keep the stored key. Changing the base URL requires entering the key again."
                : "Stored encrypted. Only a masked version is shown after saving."
            }
          >
            <Input
              id={f("apiKey")}
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              placeholder={stored && !baseUrlChanged ? stored.apiKeyMask : "Paste API key"}
              value={form.apiKey}
              aria-invalid={!!errors.apiKey || undefined}
              onChange={(e) => set("apiKey", e.target.value)}
            />
          </Field>
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium">Models</span>
            <Button variant="secondary" size="sm" className="rounded-lg font-medium" loading={fetching === "main"} disabled={fetching !== null} onClick={() => void fetchModels("main")}>
              {fetching !== "main" && <IconRetry size={16} />}
              {fetching === "main" ? "Fetching…" : "Fetch models"}
            </Button>
          </div>
          <datalist id={listId}>
            {models.main.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <datalist id={textListId}>
            {models.text.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <Field id={f("tmodel")} label="Transcription model" labelClassName="text-[13px]" error={errors.transcriptionModel}>
              <Input
                id={f("tmodel")}
                list={listId}
                autoComplete="off"
                spellCheck={false}
                placeholder="Pick or type a model"
                value={form.transcriptionModel}
                aria-invalid={!!errors.transcriptionModel || undefined}
                onChange={(e) => set("transcriptionModel", e.target.value)}
              />
            </Field>
            <Field id={f("xmodel")} label="Text model" labelClassName="text-[13px]" error={errors.textModel}>
              <Input
                id={f("xmodel")}
                list={form.separateText ? textListId : listId}
                autoComplete="off"
                spellCheck={false}
                placeholder="Pick or type a model"
                value={form.textModel}
                aria-invalid={!!errors.textModel || undefined}
                onChange={(e) => set("textModel", e.target.value)}
              />
            </Field>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-1" checked={form.separateText} onChange={(e) => set("separateText", e.target.checked)} />
            <span>
              Use a different provider for the text model
              <span className="block text-[13px] text-subtle">The provider above then only transcribes audio.</span>
            </span>
          </label>
          {form.separateText && (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              <Field id={f("textBaseUrl")} label="Text provider base URL" labelClassName="text-[13px]" error={errors.textBaseUrl}>
                <Input
                  id={f("textBaseUrl")}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://ai.sumopod.com/v1"
                  value={form.textBaseUrl}
                  aria-invalid={!!errors.textBaseUrl || undefined}
                  onChange={(e) => set("textBaseUrl", e.target.value)}
                />
              </Field>
              <Field
                id={f("textApiKey")}
                label="Text provider API key"
                labelClassName="text-[13px]"
                error={errors.textApiKey}
                help={textKeyNeeded ? "Stored encrypted. Only a masked version is shown after saving." : "Leave empty to keep the stored key."}
              >
                <Input
                  id={f("textApiKey")}
                  type="password"
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder={textKeyNeeded ? "Paste API key" : (stored?.textApiKeyMask ?? "")}
                  value={form.textApiKey}
                  aria-invalid={!!errors.textApiKey || undefined}
                  onChange={(e) => set("textApiKey", e.target.value)}
                />
              </Field>
              <div>
                <Button variant="secondary" size="sm" className="rounded-lg font-medium" loading={fetching === "text"} disabled={fetching !== null} onClick={() => void fetchModels("text")}>
                  {fetching !== "text" && <IconRetry size={16} />}
                  {fetching === "text" ? "Fetching…" : "Fetch text models"}
                </Button>
              </div>
            </div>
          )}
          <span role="status" className={cx("text-[13px]", modelsMsg?.tone === "err" ? "text-err-pill" : modelsMsg ? "text-ok-ink" : "text-subtle")}>
            {modelsMsg?.text ?? "Some providers don't list their models. You can type a model name instead."}
          </span>
        </div>

        <details className="group border-t border-line pt-4" open={hasRates || undefined}>
          <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="transition-transform group-open:rotate-90">
              <path d="M9 6l6 6-6 6" />
            </svg>
            Price rates (optional, for usage estimates)
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {(
              [
                ["pricePerAudioMinuteUsd", "USD per audio minute"],
                ["pricePer1mInputTokensUsd", "USD per 1M input tokens"],
                ["pricePer1mOutputTokensUsd", "USD per 1M output tokens"],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} id={f(k)} label={label} labelClassName="text-[13px]" error={errors[k]}>
                <Input
                  id={f(k)}
                  size="sm"
                  inputMode="decimal"
                  placeholder="Not set"
                  value={form[k]}
                  aria-invalid={!!errors[k] || undefined}
                  onChange={(e) => set(k, e.target.value)}
                />
              </Field>
            ))}
          </div>
        </details>

        {test.kind !== "idle" && <TestPanel state={test} />}
        {saveMsg && (
          <Alert tone={saveMsg.tone === "ok" ? "success" : "error"} icon={false}>
            {saveMsg.text}
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {role === "fallback" && stored && (
            <div className="mr-auto flex items-center gap-2">
              {confirmRemove ? (
                <>
                  <span className="text-sm text-muted-foreground">Remove the fallback?</span>
                  <Button variant="secondary" size="sm" className="border-err text-err-pill hover:border-err hover:text-err-pill" loading={removing} onClick={() => void remove()}>
                    Remove
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
                    Keep
                  </Button>
                </>
              ) : (
                <Button variant="ghost" size="sm" className="text-err-pill hover:text-err-pill" onClick={() => setConfirmRemove(true)}>
                  Remove fallback
                </Button>
              )}
            </div>
          )}
          {role === "fallback" && !stored && onCancel && (
            <Button variant="ghost" className="mr-auto" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button variant="secondary" loading={testing} onClick={() => void runTest()}>
            {testing ? "Testing…" : "Test connection"}
          </Button>
          <Button type="submit" variant="dark" className="px-5" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </section>
  );
}

function TestPanel({ state }: { state: Exclude<TestState, { kind: "idle" }> }) {
  if (state.kind === "error") {
    return (
      <div role="alert" className="rounded-xl border border-err-line bg-err-wash px-4 py-3.5 text-sm">
        <span className="font-medium">Test couldn&apos;t run</span> — {state.message}
      </div>
    );
  }
  const rows =
    state.kind === "testing"
      ? [
          { name: "Text completion", ok: null, text: "running…" },
          { name: "Transcription", ok: null, text: "waiting" },
        ]
      : [
          { name: "Text completion", ...describe(state.result.text) },
          { name: "Transcription", ...describe(state.result.transcription) },
        ];
  const passed = state.kind === "done" && state.result.text.ok && state.result.transcription.ok;
  const failed = state.kind === "done" && !passed;
  return (
    <div
      role="status"
      className={cx(
        "flex flex-col gap-2.5 rounded-xl border px-4 py-3.5",
        failed ? "border-err-line bg-err-wash" : passed ? "border-ok-line bg-ok-wash" : "border-line bg-canvas",
      )}
    >
      <span className="text-sm font-medium">{state.kind === "testing" ? "Testing connection…" : passed ? "Test passed" : "Test failed"}</span>
      {rows.map((r) => (
        <div key={r.name} className="flex items-start gap-2.5 text-sm leading-[1.45]">
          <span
            aria-hidden="true"
            className={cx(
              "flex size-5 flex-none items-center justify-center rounded-full text-[13px] font-bold text-white",
              r.ok === null ? "bg-faint" : r.ok ? "bg-ok" : "bg-err",
            )}
          >
            {r.ok === null ? "…" : r.ok ? "✓" : "!"}
          </span>
          <span className="[overflow-wrap:anywhere]">
            <strong className="font-medium">{r.name}</strong> — {r.text}
          </span>
        </div>
      ))}
    </div>
  );
}

function describe(c: { ok: boolean; durationMs: number | null; error: string | null }) {
  return {
    ok: c.ok,
    text: c.ok ? `OK${c.durationMs !== null ? ` in ${(c.durationMs / 1000).toFixed(1)} s` : ""}` : (c.error ?? "Failed"),
  };
}

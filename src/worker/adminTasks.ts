// "Fetch models" and "Test connection" run here so web never calls a provider (PRD §7, §11).
import { APIConnectionError, APIError } from "openai";
import { chatCompletion, listModels, sampleWav, transcribe, type Provider } from "../shared/ai/client";
import { redact } from "../shared/config/redact";
import { decryptSecret } from "../shared/crypto";
import { ADMIN_TASK_TIMEOUT_MS, type AdminTaskPayload } from "../shared/queue";
import type { CheckResult, FetchModelsResult, TestConnectionResult } from "../shared/contracts/api";

function describe(error: unknown, apiKey: string): string {
  if (error instanceof APIConnectionError) return "Couldn't reach the provider (connection error or timeout).";
  if (error instanceof APIError && error.status) return redact(`${error.status} — ${error.message.replace(/^\d{3}\s*/, "").replace("status code (no body)", "Not found.")}`, [apiKey]);
  const name = error instanceof Error ? error.name : "";
  if (name === "TimeoutError" || name === "AbortError") return "The provider didn't answer in time.";
  return redact(error instanceof Error ? error.message : "The request failed.", [apiKey]);
}

/** A bare 404 says nothing useful, so point at the likely cause. */
function hint(error: unknown, baseUrl: string, kind: "models" | "text" | "transcription"): string {
  if (!(error instanceof APIError) || error.status !== 404) return "";
  if (new URL(baseUrl).pathname === "/") return " Check the base URL: most providers need /v1 at the end.";
  if (kind === "transcription") return " This provider may not offer audio transcription, or the model name is wrong.";
  return kind === "text" ? " Check the model name and the base URL." : " Check the base URL.";
}

async function check(apiKey: string, call: () => Promise<unknown>, explain: (error: unknown) => string): Promise<CheckResult> {
  const started = Date.now();
  try {
    await call();
    return { ok: true, durationMs: Date.now() - started, error: null };
  } catch (e) {
    return { ok: false, durationMs: null, error: describe(e, apiKey) + explain(e) };
  }
}

export async function runAdminTask(payload: AdminTaskPayload, createdAt: number): Promise<FetchModelsResult | TestConnectionResult> {
  const remaining = ADMIN_TASK_TIMEOUT_MS - (Date.now() - createdAt);
  if (remaining <= 0) throw new Error("The task expired before a worker picked it up.");
  const apiKey = decryptSecret(payload.apiKeyEncrypted);
  const signal = AbortSignal.timeout(remaining);

  if (payload.kind === "models") {
    try {
      return { models: await listModels(payload.baseUrl, apiKey, signal) };
    } catch (e) {
      throw new Error(describe(e, apiKey) + hint(e, payload.baseUrl, "models"));
    }
  }

  const provider: Provider = {
    role: "PRIMARY",
    baseUrl: payload.baseUrl,
    apiKey,
    textModel: payload.textModel ?? "",
    transcriptionModel: payload.transcriptionModel ?? "",
  };
  const textProvider: Provider = payload.text
    ? { ...provider, baseUrl: payload.text.baseUrl, apiKey: decryptSecret(payload.text.apiKeyEncrypted) }
    : provider;
  const [text, transcription] = await Promise.all([
    check(
      textProvider.apiKey,
      () => chatCompletion(textProvider, [{ role: "user", content: "Reply with the single word OK." }], signal),
      (e) => hint(e, textProvider.baseUrl, "text"),
    ),
    check(
      apiKey,
      () => transcribe(provider, sampleWav(), "sample.wav", signal),
      (e) => hint(e, payload.baseUrl, "transcription"),
    ),
  ]);
  return { text, transcription };
}

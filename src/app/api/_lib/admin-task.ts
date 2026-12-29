import type { ProviderRole } from "@prisma/client";
import { db } from "@/shared/db";
import { enqueueAdminTask, withTimeout, type AdminTaskPayload } from "@/shared/queue";
import { apiKeyRequired, resolveKey, storedTextEndpoint, textApiKeyRequired } from "./ai-config";
import { HttpError, json } from "./http";

interface Overrides {
  baseUrl?: string;
  apiKey?: string;
  transcriptionModel?: string;
  textModel?: string;
  /** Omitted keeps the stored text provider; null means the main provider serves the text model. */
  textBaseUrl?: string | null;
  textApiKey?: string;
}

async function enqueue(payload: AdminTaskPayload) {
  try {
    return json({ taskId: await withTimeout(enqueueAdminTask(payload)) }, 202);
  } catch {
    throw new HttpError(503, "QUEUE_UNAVAILABLE", "The task queue is unavailable. Try again shortly.");
  }
}

/** Merges unsaved form values with the stored row and hands the work to the worker. */
export async function submitAdminTask(kind: AdminTaskPayload["kind"], role: ProviderRole, input: Overrides) {
  const stored = await db.aiProviderConfig.findUnique({ where: { role } });
  const baseUrl = input.baseUrl ?? stored?.baseUrl;
  if (!baseUrl) throw new HttpError(400, "VALIDATION_ERROR", "Enter the base URL first.");

  const main = resolveKey(baseUrl, input.apiKey, stored);
  if (!main) throw apiKeyRequired(!!stored);
  const { apiKeyEncrypted } = main;
  if (kind === "models") return enqueue({ kind, baseUrl, apiKeyEncrypted });

  const transcriptionModel = input.transcriptionModel ?? stored?.transcriptionModel;
  const textModel = input.textModel ?? stored?.textModel;
  if (!transcriptionModel || !textModel) {
    throw new HttpError(400, "VALIDATION_ERROR", "Choose a transcription model and a text model first.");
  }

  const storedText = storedTextEndpoint(stored);
  const textBaseUrl = input.textBaseUrl === undefined ? storedText?.baseUrl : input.textBaseUrl;
  if (!textBaseUrl) return enqueue({ kind, baseUrl, apiKeyEncrypted, transcriptionModel, textModel });
  const text = resolveKey(textBaseUrl, input.textApiKey, storedText);
  if (!text) throw textApiKeyRequired(!!storedText);
  return enqueue({ kind, baseUrl, apiKeyEncrypted, transcriptionModel, textModel, text: { baseUrl: textBaseUrl, apiKeyEncrypted: text.apiKeyEncrypted } });
}

/** "Fetch models" for the separate text provider. */
export async function submitTextModelsTask(role: ProviderRole, input: Pick<Overrides, "baseUrl" | "apiKey">) {
  const stored = storedTextEndpoint(await db.aiProviderConfig.findUnique({ where: { role } }));
  const baseUrl = input.baseUrl ?? stored?.baseUrl;
  if (!baseUrl) throw new HttpError(400, "VALIDATION_ERROR", "Enter the text provider's base URL first.");
  const key = resolveKey(baseUrl, input.apiKey, stored);
  if (!key) throw textApiKeyRequired(!!stored);
  return enqueue({ kind: "models", baseUrl, apiKeyEncrypted: key.apiKeyEncrypted });
}

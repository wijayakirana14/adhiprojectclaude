import type { ProviderRole } from "@prisma/client";
import { encryptSecret } from "@/shared/crypto";
import { db } from "@/shared/db";
import { enqueueAdminTask, withTimeout, type AdminTaskPayload } from "@/shared/queue";
import { apiKeyRequired } from "./ai-config";
import { HttpError, json } from "./http";

interface Overrides {
  baseUrl?: string;
  apiKey?: string;
  transcriptionModel?: string;
  textModel?: string;
}

/** Merges unsaved form values with the stored row and hands the work to the worker. */
export async function submitAdminTask(kind: AdminTaskPayload["kind"], role: ProviderRole, input: Overrides) {
  const stored = await db.aiProviderConfig.findUnique({ where: { role } });
  const baseUrl = input.baseUrl ?? stored?.baseUrl;
  if (!baseUrl) throw new HttpError(400, "VALIDATION_ERROR", "Enter the base URL first.");

  // A stored key is never sent to a new host (PRD §9).
  let apiKeyEncrypted: string;
  if (input.apiKey) apiKeyEncrypted = encryptSecret(input.apiKey);
  else if (stored && stored.baseUrl === baseUrl) apiKeyEncrypted = stored.apiKeyEncrypted;
  else throw apiKeyRequired(!!stored);

  const transcriptionModel = input.transcriptionModel ?? stored?.transcriptionModel;
  const textModel = input.textModel ?? stored?.textModel;
  if (kind === "test" && (!transcriptionModel || !textModel)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Choose a transcription model and a text model first.");
  }

  try {
    const taskId = await withTimeout(enqueueAdminTask({ kind, baseUrl, apiKeyEncrypted, transcriptionModel, textModel }));
    return json({ taskId }, 202);
  } catch {
    throw new HttpError(503, "QUEUE_UNAVAILABLE", "The task queue is unavailable. Try again shortly.");
  }
}

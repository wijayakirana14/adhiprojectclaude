import type { AiProviderConfig, ProviderRole } from "@prisma/client";
import { z } from "zod";
import type { AiProviderConfigView } from "@/shared/contracts/api";
import { encryptSecret, maskKey } from "@/shared/crypto";
import { HttpError, notFound } from "./http";

export function parseRole(slug: string): ProviderRole {
  if (slug === "primary") return "PRIMARY";
  if (slug === "fallback") return "FALLBACK";
  throw notFound();
}

export const baseUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    if (!URL.canParse(v)) return false;
    const url = new URL(v);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password;
  }, "Enter a full http(s) URL")
  .transform((v) => v.replace(/\/+$/, ""));

export const apiKeySchema = z.string().trim().min(1).max(500).optional();
export const modelSchema = z.string().trim().min(1).max(200);

export const apiKeyRequired = (hasStored: boolean) =>
  new HttpError(400, "API_KEY_REQUIRED", hasStored ? "The base URL changed, so enter the API key again." : "An API key is required.");

export const textApiKeyRequired = (hasStored: boolean) =>
  new HttpError(
    400,
    "TEXT_API_KEY_REQUIRED",
    hasStored ? "The text provider's base URL changed, so enter its API key again." : "An API key is required for the text provider.",
  );

/** The stored text endpoint, or null when the main provider serves the text model. */
export function storedTextEndpoint(row: AiProviderConfig | null) {
  if (!row?.textBaseUrl || !row.textApiKeyEncrypted) return null;
  return { baseUrl: row.textBaseUrl, apiKeyEncrypted: row.textApiKeyEncrypted, apiKeyMask: row.textApiKeyMask ?? "***" };
}

/** Picks the key for a host. A stored key is never sent to a new host (PRD §9), so null means "ask for it". */
export function resolveKey(baseUrl: string, apiKey: string | undefined, stored: { baseUrl: string; apiKeyEncrypted: string; apiKeyMask: string } | null) {
  if (apiKey) return { apiKeyEncrypted: encryptSecret(apiKey), apiKeyMask: maskKey(apiKey) };
  if (stored?.baseUrl === baseUrl) return { apiKeyEncrypted: stored.apiKeyEncrypted, apiKeyMask: stored.apiKeyMask };
  return null;
}

/** Only the mask ever leaves the server (PRD §12). */
export function configView(row: AiProviderConfig): AiProviderConfigView {
  return {
    role: row.role,
    baseUrl: row.baseUrl,
    apiKeyMask: row.apiKeyMask,
    transcriptionModel: row.transcriptionModel,
    textModel: row.textModel,
    textBaseUrl: row.textBaseUrl,
    textApiKeyMask: row.textApiKeyMask,
    pricePerAudioMinuteUsd: row.pricePerAudioMinuteUsd?.toString() ?? null,
    pricePer1mInputTokensUsd: row.pricePer1mInputTokensUsd?.toString() ?? null,
    pricePer1mOutputTokensUsd: row.pricePer1mOutputTokensUsd?.toString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

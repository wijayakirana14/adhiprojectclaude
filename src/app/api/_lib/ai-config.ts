import type { AiProviderConfig, ProviderRole } from "@prisma/client";
import { z } from "zod";
import type { AiProviderConfigView } from "@/shared/contracts/api";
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

/** Only the mask ever leaves the server (PRD §12). */
export function configView(row: AiProviderConfig): AiProviderConfigView {
  return {
    role: row.role,
    baseUrl: row.baseUrl,
    apiKeyMask: row.apiKeyMask,
    transcriptionModel: row.transcriptionModel,
    textModel: row.textModel,
    pricePerAudioMinuteUsd: row.pricePerAudioMinuteUsd?.toString() ?? null,
    pricePer1mInputTokensUsd: row.pricePer1mInputTokensUsd?.toString() ?? null,
    pricePer1mOutputTokensUsd: row.pricePer1mOutputTokensUsd?.toString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

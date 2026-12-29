export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { apiKeyRequired, apiKeySchema, baseUrlSchema, configView, modelSchema, parseRole, resolveKey, storedTextEndpoint, textApiKeyRequired } from "../../../../_lib/ai-config";
import { json, noContent, notFound, readJson, route } from "../../../../_lib/http";
import { requireAdmin } from "../../../../_lib/session";
import { db } from "@/shared/db";

const rate = z
  .string()
  .trim()
  .regex(/^\d{1,6}(\.\d{1,12})?$/, "Use a number like 0.006")
  .nullish()
  .transform((v) => v ?? null);

const schema = z.object({
  baseUrl: baseUrlSchema,
  apiKey: apiKeySchema,
  transcriptionModel: modelSchema,
  textModel: modelSchema,
  textBaseUrl: baseUrlSchema.nullish().transform((v) => v ?? null),
  textApiKey: apiKeySchema,
  pricePerAudioMinuteUsd: rate,
  pricePer1mInputTokensUsd: rate,
  pricePer1mOutputTokensUsd: rate,
});

export const PUT = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  const role = parseRole(params.role);
  const { apiKey, textApiKey, ...input } = await readJson(req, schema);
  const stored = await db.aiProviderConfig.findUnique({ where: { role } });
  const main = resolveKey(input.baseUrl, apiKey, stored);
  if (!main) throw apiKeyRequired(!!stored);

  const storedText = storedTextEndpoint(stored);
  const text = input.textBaseUrl === null ? null : resolveKey(input.textBaseUrl, textApiKey, storedText);
  if (input.textBaseUrl !== null && !text) throw textApiKeyRequired(!!storedText);

  const key = { ...main, textApiKeyEncrypted: text?.apiKeyEncrypted ?? null, textApiKeyMask: text?.apiKeyMask ?? null };
  const row = await db.aiProviderConfig.upsert({
    where: { role },
    update: { ...input, ...key },
    create: { role, ...input, ...key },
  });
  return json({ config: configView(row) });
});

export const DELETE = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  if (params.role !== "fallback") throw notFound();
  await db.aiProviderConfig.deleteMany({ where: { role: "FALLBACK" } });
  return noContent();
});

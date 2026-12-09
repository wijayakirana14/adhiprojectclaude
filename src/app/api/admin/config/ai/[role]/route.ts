export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { apiKeyRequired, apiKeySchema, baseUrlSchema, configView, modelSchema, parseRole } from "../../../../_lib/ai-config";
import { json, noContent, notFound, readJson, route } from "../../../../_lib/http";
import { requireAdmin } from "../../../../_lib/session";
import { encryptSecret, maskKey } from "@/shared/crypto";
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
  pricePerAudioMinuteUsd: rate,
  pricePer1mInputTokensUsd: rate,
  pricePer1mOutputTokensUsd: rate,
});

export const PUT = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  const role = parseRole(params.role);
  const { apiKey, ...input } = await readJson(req, schema);
  const stored = await db.aiProviderConfig.findUnique({ where: { role } });
  if (!apiKey && (!stored || stored.baseUrl !== input.baseUrl)) throw apiKeyRequired(!!stored);

  const key = apiKey
    ? { apiKeyEncrypted: encryptSecret(apiKey), apiKeyMask: maskKey(apiKey) }
    : { apiKeyEncrypted: stored!.apiKeyEncrypted, apiKeyMask: stored!.apiKeyMask };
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

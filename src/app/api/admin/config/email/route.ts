export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { apiKeySchema } from "../../../_lib/ai-config";
import { emailSchema, HttpError, json, readJson, route } from "../../../_lib/http";
import { requireAdmin } from "../../../_lib/session";
import { encryptSecret, maskKey } from "@/shared/crypto";
import { db } from "@/shared/db";

const view = (row: { apiKeyMask: string; senderName: string; senderEmail: string }) => ({
  apiKeyMask: row.apiKeyMask,
  senderName: row.senderName,
  senderEmail: row.senderEmail,
});

const schema = z.object({
  apiKey: apiKeySchema,
  // Becomes part of the From header.
  senderName: z.string().trim().min(1).max(100).regex(/^[^<>"\r\n]+$/, 'Remove <, > and " characters'),
  senderEmail: emailSchema,
});

export const GET = route(async (req) => {
  await requireAdmin(req);
  const row = await db.emailConfig.findUnique({ where: { id: "default" } });
  return json(row ? view(row) : null);
});

export const PUT = route(async (req) => {
  await requireAdmin(req);
  const { apiKey, ...sender } = await readJson(req, schema);
  const stored = await db.emailConfig.findUnique({ where: { id: "default" } });
  if (!apiKey && !stored) throw new HttpError(400, "API_KEY_REQUIRED", "An API key is required.");

  const key = apiKey
    ? { apiKeyEncrypted: encryptSecret(apiKey), apiKeyMask: maskKey(apiKey) }
    : { apiKeyEncrypted: stored!.apiKeyEncrypted, apiKeyMask: stored!.apiKeyMask };
  const row = await db.emailConfig.upsert({
    where: { id: "default" },
    update: { ...sender, ...key },
    create: { id: "default", ...sender, ...key },
  });
  return json({ config: view(row) });
});

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { submitAdminTask } from "../../../../../_lib/admin-task";
import { apiKeySchema, baseUrlSchema, modelSchema, parseRole } from "../../../../../_lib/ai-config";
import { readJson, route } from "../../../../../_lib/http";
import { requireAdmin } from "../../../../../_lib/session";

const schema = z.object({
  baseUrl: baseUrlSchema.optional(),
  apiKey: apiKeySchema,
  transcriptionModel: modelSchema.optional(),
  textModel: modelSchema.optional(),
  textBaseUrl: baseUrlSchema.nullish(),
  textApiKey: apiKeySchema,
});

export const POST = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  const role = parseRole(params.role);
  return submitAdminTask("test", role, await readJson(req, schema));
});

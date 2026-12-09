export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { submitAdminTask } from "../../../../../_lib/admin-task";
import { apiKeySchema, baseUrlSchema, parseRole } from "../../../../../_lib/ai-config";
import { readJson, route } from "../../../../../_lib/http";
import { requireAdmin } from "../../../../../_lib/session";

export const POST = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  const role = parseRole(params.role);
  const input = await readJson(req, z.object({ baseUrl: baseUrlSchema.optional(), apiKey: apiKeySchema }));
  return submitAdminTask("models", role, input);
});

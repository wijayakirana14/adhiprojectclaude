export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { submitAdminTask, submitTextModelsTask } from "../../../../../_lib/admin-task";
import { apiKeySchema, baseUrlSchema, parseRole } from "../../../../../_lib/ai-config";
import { readJson, route } from "../../../../../_lib/http";
import { requireAdmin } from "../../../../../_lib/session";

const schema = z.object({ baseUrl: baseUrlSchema.optional(), apiKey: apiKeySchema, service: z.enum(["main", "text"]).default("main") });

export const POST = route<{ role: string }>(async (req, params) => {
  await requireAdmin(req);
  const role = parseRole(params.role);
  const { service, ...input } = await readJson(req, schema);
  return service === "text"
    ? submitTextModelsTask(role, input)
    : submitAdminTask("models", role, input);
});

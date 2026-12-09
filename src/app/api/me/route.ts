export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, route } from "../_lib/http";
import { requireUser } from "../_lib/session";
import { env } from "@/shared/config/env";
import { isAiReady } from "@/shared/config/loaders";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  return json({ user, aiReady: await isAiReady(), maxUploadSize: env.maxUploadSize() });
});

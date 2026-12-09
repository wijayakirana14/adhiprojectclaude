export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { configView } from "../../../_lib/ai-config";
import { json, route } from "../../../_lib/http";
import { requireAdmin } from "../../../_lib/session";
import { loadAiRows } from "@/shared/config/loaders";

export const GET = route(async (req) => {
  await requireAdmin(req);
  const { primary, fallback } = await loadAiRows();
  return json({ primary: primary && configView(primary), fallback: fallback && configView(fallback) });
});

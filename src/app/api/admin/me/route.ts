export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, route } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";

export const GET = route(async (req) => json({ admin: await requireAdmin(req) }));

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { noContent, route } from "../../../_lib/http";
import { endAdminSession, requireAdmin } from "../../../_lib/session";

export const POST = route(async (req) => {
  await requireAdmin(req);
  const res = noContent();
  await endAdminSession(req, res);
  return res;
});

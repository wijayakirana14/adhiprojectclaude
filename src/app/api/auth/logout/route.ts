export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { noContent, route } from "../../_lib/http";
import { endUserSession, requireUser } from "../../_lib/session";

export const POST = route(async (req) => {
  await requireUser(req);
  const res = noContent();
  await endUserSession(req, res);
  return res;
});

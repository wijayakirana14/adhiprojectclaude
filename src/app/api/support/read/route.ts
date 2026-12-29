export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { noContent, route } from "../../_lib/http";
import { requireUser } from "../../_lib/session";
import { db } from "@/shared/db";

export const POST = route(async (req) => {
  const user = await requireUser(req);
  await db.supportThread.updateMany({ where: { userId: user.id }, data: { readAt: new Date() } });
  return noContent();
});

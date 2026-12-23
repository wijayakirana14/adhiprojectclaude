export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { noContent, notFound, route } from "../../../_lib/http";
import { requireAdmin } from "../../../_lib/session";
import { db } from "@/shared/db";

/** Cancels a plan. The row stays as history; notes already made are not affected. */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin(req);
  const { count } = await db.planGrant.updateMany({ where: { id, cancelledAt: null }, data: { cancelledAt: new Date() } });
  if (!count) throw notFound("Plan not found or already cancelled.");
  return noContent();
});

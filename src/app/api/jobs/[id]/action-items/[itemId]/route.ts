export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { json, notFound, readJson, route } from "../../../../_lib/http";
import { requireUser } from "../../../../_lib/session";
import { db } from "@/shared/db";

export const PATCH = route<{ id: string; itemId: string }>(async (req, { id, itemId }) => {
  const user = await requireUser(req);
  const { isDone } = await readJson(req, z.object({ isDone: z.boolean() }));
  const where = { id: itemId, jobId: id, job: { userId: user.id } };
  const { count } = await db.actionItem.updateMany({ where, data: { isDone, completedAt: isDone ? new Date() : null } });
  if (!count) throw notFound();
  const actionItem = await db.actionItem.findFirstOrThrow({
    where,
    select: { id: true, position: true, text: true, assignee: true, dueText: true, isDone: true },
  });
  return json({ actionItem });
});

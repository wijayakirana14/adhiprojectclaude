export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, notFound, route } from "../../../_lib/http";
import { requireUser } from "../../../_lib/session";
import { db } from "@/shared/db";
import { queuePosition, withTimeout } from "@/shared/queue";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const job = await db.job.findFirst({
    where: { id, userId: user.id },
    select: { status: true, stage: true, progress: true, retryCount: true, errorCode: true, errorMessage: true },
  });
  if (!job) throw notFound("Note not found.");
  const position = job.status === "queued" ? await withTimeout(queuePosition(id), 1500).catch(() => null) : null;
  return json({ ...job, queuePosition: position });
});

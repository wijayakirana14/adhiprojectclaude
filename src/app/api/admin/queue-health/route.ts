export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { HttpError, json, route } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";
import { db } from "@/shared/db";
import { getQueue, QUEUE_NAMES, withTimeout } from "@/shared/queue";

export const GET = route(async (req) => {
  await requireAdmin(req);
  let counts: Record<string, number>;
  try {
    counts = await withTimeout(getQueue(QUEUE_NAMES.pipeline).getJobCounts("waiting", "active", "delayed", "paused", "prioritized"));
  } catch {
    throw new HttpError(503, "QUEUE_UNAVAILABLE", "Can't reach Redis.");
  }
  // `failed` comes from the database so it survives queue cleanup (PRD §9).
  const failed = await db.job.count({ where: { status: "failed" } });
  return json({
    waiting: (counts.waiting ?? 0) + (counts.paused ?? 0) + (counts.prioritized ?? 0),
    active: counts.active ?? 0,
    delayed: counts.delayed ?? 0,
    failed,
  });
});

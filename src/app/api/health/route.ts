export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json } from "../_lib/http";
import { db } from "@/shared/db";
import { getQueue, QUEUE_NAMES, withTimeout } from "@/shared/queue";

export async function GET() {
  try {
    await withTimeout(db.$queryRaw`SELECT 1`, 3000);
    await withTimeout(getQueue(QUEUE_NAMES.pipeline).getJobCounts("waiting"), 3000);
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 503);
  }
}

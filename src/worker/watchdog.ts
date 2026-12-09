// The single recovery authority (PRD §11 "Watchdog").
import { PipelineError } from "../shared/ai/errors";
import { db } from "../shared/db";
import { enqueuePipeline, liveJobIds } from "../shared/queue";
import { failJob } from "./finalize";
import { log } from "./log";

const STALL_MS = 30 * 60_000;
const LOST_MS = 5 * 60_000;
export const MAX_WATCHDOG_REQUEUES = 3;

export async function runWatchdog(now = new Date()): Promise<void> {
  const stallCutoff = new Date(now.getTime() - STALL_MS);
  const stalled = await db.job.findMany({
    where: { status: "processing", OR: [{ heartbeatAt: { lt: stallCutoff } }, { heartbeatAt: null, updatedAt: { lt: stallCutoff } }] },
    select: { id: true, runId: true, heartbeatAt: true, watchdogCount: true },
  });

  for (const job of stalled) {
    // Conditions repeat what was read, so a run that just woke up is left alone.
    const unchanged = { id: job.id, status: "processing" as const, runId: job.runId, heartbeatAt: job.heartbeatAt };
    if (job.watchdogCount < MAX_WATCHDOG_REQUEUES) {
      const { count } = await db.job.updateMany({
        where: unchanged,
        data: { status: "queued", runId: null, watchdogCount: { increment: 1 } },
      });
      if (count) {
        await enqueuePipeline(job.id);
        log("watchdog", `requeued stalled job ${job.id}`);
      }
    } else if (await failJob(unchanged, new PipelineError("STALLED"))) {
      log("watchdog", `job ${job.id} failed as stalled`);
    }
  }

  const lost = await db.job.findMany({
    where: { status: "queued", updatedAt: { lt: new Date(now.getTime() - LOST_MS) } },
    select: { id: true },
  });
  if (!lost.length) return;
  const live = await liveJobIds();
  for (const job of lost) {
    if (live.has(job.id)) continue;
    await enqueuePipeline(job.id);
    log("watchdog", `re-added lost queue entry for job ${job.id}`);
  }
}

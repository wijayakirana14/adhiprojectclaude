// Worker entry point: `node dist/worker.js`. No HTTP port (PRD §7).
import { Worker } from "bullmq";
import { env, requireEnv, WORKER_ENV } from "../shared/config/env";
import { db } from "../shared/db";
import { closeQueues, getQueue, QUEUE_NAMES, redisConnection, type AdminTaskPayload, type PipelinePayload } from "../shared/queue";
import { runAdminTask } from "./adminTasks";
import { log } from "./log";
import { processPipelineJob, RetryLater } from "./pipeline";
import { runWatchdog } from "./watchdog";

const WATCHDOG_EVERY_MS = 5 * 60_000;

async function main() {
  requireEnv(WORKER_ENV, "worker");
  const shutdown = new AbortController();
  const connection = redisConnection();

  const pipeline = new Worker<PipelinePayload>(QUEUE_NAMES.pipeline, (job) => processPipelineJob(job.data.jobId, shutdown.signal), {
    connection,
    concurrency: env.workerConcurrency(),
    maxStalledCount: 0, // the watchdog is the single recovery authority
    settings: { backoffStrategy: (_attempts, _type, error) => (error instanceof RetryLater ? error.delayMs : 30_000) },
  });
  const adminTasks = new Worker<AdminTaskPayload>(QUEUE_NAMES.adminTasks, (job) => runAdminTask(job.data, job.timestamp), {
    connection,
    concurrency: 1,
  });
  const maintenance = new Worker(QUEUE_NAMES.maintenance, () => runWatchdog(), { connection, concurrency: 1 });

  const workers = [pipeline, adminTasks, maintenance];
  for (const worker of workers) worker.on("error", (e) => log(worker.name, "worker error", e));
  maintenance.on("failed", (_job, e) => log("watchdog", "run failed", e));

  await getQueue(QUEUE_NAMES.maintenance).upsertJobScheduler(
    "watchdog",
    { every: WATCHDOG_EVERY_MS },
    { name: "watchdog", opts: { removeOnComplete: true, removeOnFail: { count: 20 } } },
  );
  log("worker", `ready (pipeline concurrency ${env.workerConcurrency()})`);

  let stopping = false;
  const stop = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    log("worker", `${signal} received, returning in-flight jobs to the queue`);
    try {
      await pipeline.pause(true);
      shutdown.abort();
      await Promise.all(workers.map((w) => w.close()));
      await closeQueues();
      await db.$disconnect();
      process.exit(0);
    } catch (e) {
      log("worker", "shutdown error", e);
      process.exit(1);
    }
  };
  process.on("SIGTERM", () => void stop("SIGTERM"));
  process.on("SIGINT", () => void stop("SIGINT"));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

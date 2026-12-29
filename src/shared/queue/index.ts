// Queue names, payload types and producers (PRD §7).
import { randomUUID } from "node:crypto";
import { Queue, type ConnectionOptions, type JobsOptions } from "bullmq";
import { env } from "../config/env";

export const QUEUE_NAMES = { pipeline: "pipeline", adminTasks: "admin-tasks", maintenance: "maintenance" } as const;

export interface PipelinePayload {
  jobId: string;
}

export interface AdminTaskPayload {
  kind: "models" | "test";
  baseUrl: string;
  /** Always encrypted, so plaintext never reaches Redis (PRD §12). */
  apiKeyEncrypted: string;
  transcriptionModel?: string;
  textModel?: string;
  /** Set when a separate provider serves the text model. */
  text?: { baseUrl: string; apiKeyEncrypted: string };
}

export const ADMIN_TASK_TIMEOUT_MS = 60_000;
export const ADMIN_TASK_TTL_SEC = 600;

export function redisConnection(): ConnectionOptions {
  const url = new URL(env.redisUrl());
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username ? decodeURIComponent(url.username) : undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) : 0,
    tls: url.protocol === "rediss:" ? {} : undefined,
    // Required by BullMQ workers; producers are bounded by withTimeout instead.
    maxRetriesPerRequest: null,
  };
}

const globalForQueues = globalThis as unknown as { anQueues?: Map<string, Queue> };
const queues = globalForQueues.anQueues ?? (globalForQueues.anQueues = new Map());

export function getQueue(name: string): Queue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, { connection: redisConnection() });
    queue.on("error", (e: Error) => console.error(`[queue:${name}]`, e.message));
    queues.set(name, queue);
  }
  return queue;
}

export async function closeQueues(): Promise<void> {
  await Promise.all([...queues.values()].map((q) => q.close()));
  queues.clear();
}

/** Redis commands wait forever while disconnected; callers that serve people need a bound. */
export function withTimeout<T>(promise: Promise<T>, ms = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Queue operation timed out")), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

export const PIPELINE_JOB_OPTIONS: JobsOptions = {
  // The real retry budget is Job.retryCount in the database; this is only a ceiling.
  attempts: 10,
  backoff: { type: "pipeline" },
  removeOnComplete: { age: 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600, count: 1000 },
};

/** The queue entry id is unique per enqueue so a requeue is never swallowed by a stale entry. */
export async function enqueuePipeline(jobId: string): Promise<void> {
  await getQueue(QUEUE_NAMES.pipeline).add("process", { jobId } satisfies PipelinePayload, {
    ...PIPELINE_JOB_OPTIONS,
    jobId: `${jobId}_${randomUUID()}`,
  });
}

export async function enqueueAdminTask(payload: AdminTaskPayload): Promise<string> {
  const taskId = `task_${randomUUID()}`;
  await getQueue(QUEUE_NAMES.adminTasks).add(payload.kind, payload, {
    jobId: taskId,
    attempts: 1,
    removeOnComplete: { age: ADMIN_TASK_TTL_SEC },
    removeOnFail: { age: ADMIN_TASK_TTL_SEC },
  });
  return taskId;
}

/** 1-based position among waiting jobs, or null when it is not waiting. */
export async function queuePosition(jobId: string): Promise<number | null> {
  const waiting = await getQueue(QUEUE_NAMES.pipeline).getJobs(["waiting"], 0, 999, true);
  const index = waiting.findIndex((j) => j?.data?.jobId === jobId);
  return index === -1 ? null : index + 1;
}

/** Job ids that still have a live queue entry (used by the watchdog). */
export async function liveJobIds(): Promise<Set<string>> {
  const entries = await getQueue(QUEUE_NAMES.pipeline).getJobs(["waiting", "delayed", "active", "prioritized", "paused"]);
  return new Set(entries.flatMap((j) => (j?.data?.jobId ? [j.data.jobId as string] : [])));
}

// The processing pipeline (PRD §11). Every database write is fenced on runId.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { AiProviderConfig, JobStage, Prisma, ProviderUsed } from "@prisma/client";
import { UnrecoverableError } from "bullmq";
import { chatCompletion, transcribe, type ChatMessage, type Provider } from "../shared/ai/client";
import { PipelineError, toPipelineError } from "../shared/ai/errors";
import { withFallback, type Providers } from "../shared/ai/fallback";
import { chargeUsage } from "../shared/billing/quota";
import { loadAiRows } from "../shared/config/loaders";
import { decryptSecret } from "../shared/crypto";
import { db } from "../shared/db";
import { enqueuePipeline } from "../shared/queue";
import { outputDir, removeDir, workDir, writeFileAtomic } from "../shared/storage";
import { CHUNK_SECONDS, probeDuration, splitAudio } from "./audio";
import { afterFinalState, estimateCost, failJob, type RoleUsage, type StageProviders } from "./finalize";
import { generateActionItems, generateMindMap, generateSummary, type Ask } from "./generate";
import { log } from "./log";
import { groupParagraphs, type Paragraph } from "./transcript";

export const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 30_000;
const HEARTBEAT_MS = 60_000;

/** Thrown to make BullMQ delay the entry; the worker's backoff strategy reads delayMs. */
export class RetryLater extends Error {
  constructor(readonly delayMs: number) {
    super("retry later");
    this.name = "RetryLater";
  }
}

class StaleRunError extends Error {
  constructor() {
    super("This run was superseded");
    this.name = "StaleRunError";
  }
}

interface Call extends RoleUsage {
  role: Provider["role"];
}

class Run {
  readonly runId = randomUUID();
  private readonly stale = new AbortController();
  readonly signal: AbortSignal;
  stageProviders: StageProviders = {};
  providerUsed: ProviderUsed | null = null;
  private calls: Call[] = [];

  constructor(readonly jobId: string, shutdown: AbortSignal) {
    this.signal = AbortSignal.any([shutdown, this.stale.signal]);
  }

  /** Updates the job (and anything in `also`) atomically, only while this run still owns it. */
  async write(data: Prisma.JobUpdateManyMutationInput = {}, also?: (tx: Prisma.TransactionClient) => Promise<unknown>): Promise<void> {
    await db.$transaction(async (tx) => {
      const { count } = await tx.job.updateMany({
        where: { id: this.jobId, runId: this.runId },
        data: { heartbeatAt: new Date(), ...data },
      });
      if (!count) {
        this.stale.abort(new StaleRunError());
        throw new StaleRunError();
      }
      await also?.(tx);
    });
  }

  async startStage(stage: JobStage, progress: number): Promise<void> {
    this.signal.throwIfAborted();
    this.calls = [];
    await this.write({ stage, progress });
  }

  /** Remembers which provider served a call. */
  async record(stage: JobStage, provider: Provider, model: string, usage: Partial<RoleUsage> = {}): Promise<void> {
    this.calls.push({ role: provider.role, inputTokens: 0, outputTokens: 0, audioSec: 0, ...usage });
    this.providerUsed = !this.providerUsed || this.providerUsed === provider.role ? provider.role : "MIXED";
    this.stageProviders[stage] = { role: provider.role, host: new URL(provider.baseUrl).host, model };
    await this.write({ providerUsed: this.providerUsed, stageProviders: this.stageProviders as Prisma.InputJsonValue });
  }

  /** Commits a stage's output together with its usage, so retried work is never counted twice. */
  async commitStage(
    stage: JobStage,
    data: Prisma.JobUpdateManyMutationInput,
    result: Prisma.JobResultUpdateInput,
    also?: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ): Promise<void> {
    const usage: NonNullable<StageProviders[string]>["usage"] = {};
    for (const call of this.calls) {
      const total = (usage[call.role] ??= { inputTokens: 0, outputTokens: 0, audioSec: 0 });
      total.inputTokens += call.inputTokens;
      total.outputTokens += call.outputTokens;
      total.audioSec += call.audioSec;
    }
    const record = this.stageProviders[stage];
    if (record) record.usage = usage;
    const sum = (k: "inputTokens" | "outputTokens") => this.calls.reduce((n, c) => n + c[k], 0);

    await this.write({ ...data, stageProviders: this.stageProviders as Prisma.InputJsonValue }, async (tx) => {
      await tx.jobResult.update({
        where: { jobId: this.jobId },
        data: { ...result, inputTokens: { increment: sum("inputTokens") }, outputTokens: { increment: sum("outputTokens") } },
      });
      await also?.(tx);
    });
  }
}

/** The text model may be served by another host than transcription; each has its own fallback chain. */
export function openProviders(rows: { primary: AiProviderConfig | null; fallback: AiProviderConfig | null }): { transcription: Providers; text: Providers } {
  if (!rows.primary) throw new PipelineError("CONFIG_INVALID");
  const open = (row: AiProviderConfig): { transcription: Provider; text: Provider } => {
    try {
      const transcription: Provider = {
        role: row.role,
        baseUrl: row.baseUrl,
        apiKey: decryptSecret(row.apiKeyEncrypted),
        transcriptionModel: row.transcriptionModel,
        textModel: row.textModel,
      };
      const text =
        row.textBaseUrl && row.textApiKeyEncrypted
          ? { ...transcription, baseUrl: row.textBaseUrl, apiKey: decryptSecret(row.textApiKeyEncrypted) }
          : transcription;
      return { transcription, text };
    } catch {
      throw new PipelineError("CONFIG_INVALID");
    }
  };
  const primary = open(rows.primary);
  const fallback = rows.fallback ? open(rows.fallback) : null;
  return {
    transcription: { primary: primary.transcription, fallback: fallback?.transcription ?? null },
    text: { primary: primary.text, fallback: fallback?.text ?? null },
  };
}

interface CachedChunk {
  paragraphs: Paragraph[];
  role: Provider["role"];
  baseUrl: string;
  model: string;
}

async function transcriptionStage(run: Run, providers: Providers, filePath: string): Promise<string> {
  await run.startStage("transcription", 0);
  const duration = await probeDuration(filePath, run.signal);
  await run.write({ audioDurationSec: Math.round(duration) });

  const audioDir = path.join(workDir(run.jobId), `audio-${run.runId}`);
  const chunks = await splitAudio(filePath, audioDir, run.signal);
  await run.write({ progress: 5 });

  const paragraphs: Paragraph[] = [];
  for (const [index, chunk] of chunks.entries()) {
    run.signal.throwIfAborted();
    // Finished chunks are cached so a retry doesn't pay for them again.
    const cacheFile = path.join(workDir(run.jobId), "transcripts", `${index}.json`);
    let cached = await readFile(cacheFile, "utf8").then((s) => JSON.parse(s) as CachedChunk).catch(() => null);
    if (!Array.isArray(cached?.paragraphs)) {
      const audio = await readFile(chunk);
      const { value, provider } = await withFallback(providers, (p) => transcribe(p, audio, path.basename(chunk), run.signal), run.signal);
      cached = { paragraphs: groupParagraphs(value.text, value.segments, index * CHUNK_SECONDS), role: provider.role, baseUrl: provider.baseUrl, model: provider.transcriptionModel };
      await writeFileAtomic(cacheFile, JSON.stringify(cached));
    }
    const seconds = index === chunks.length - 1 ? Math.max(0, duration - index * CHUNK_SECONDS) : CHUNK_SECONDS;
    await run.record("transcription", { ...providers.primary, role: cached.role, baseUrl: cached.baseUrl }, cached.model, { audioSec: Math.round(seconds) });
    paragraphs.push(...cached.paragraphs);
    await run.write({ progress: 5 + Math.round((50 * (index + 1)) / chunks.length) });
  }

  const transcript = paragraphs.map((p) => p.text).join("\n\n");
  if (!transcript) throw new PipelineError("AUDIO_INVALID", "No speech was detected in the recording.");
  await run.commitStage("transcription", { progress: 55 }, { transcript, transcriptStarts: paragraphs.map((p) => p.start) });
  await writeFileAtomic(path.join(outputDir(run.jobId), "transcript.txt"), transcript);
  await removeDir(audioDir);
  return transcript;
}

async function runStages(run: Run): Promise<void> {
  const job = await db.job.findUniqueOrThrow({ where: { id: run.jobId } });
  run.stageProviders = (job.stageProviders as StageProviders | null) ?? {};
  run.providerUsed = job.providerUsed;

  const providers = openProviders(await loadAiRows()); // fresh for every job (PRD §7)
  const done = await db.jobResult.upsert({ where: { jobId: job.id }, update: {}, create: { jobId: job.id } });

  const asker =
    (stage: JobStage): Ask =>
    async (messages: ChatMessage[]) => {
      const { value, provider } = await withFallback(providers.text, (p) => chatCompletion(p, messages, run.signal), run.signal);
      await run.record(stage, provider, provider.textModel, { inputTokens: value.inputTokens, outputTokens: value.outputTokens });
      return value.text;
    };

  // A stage whose output already exists is skipped.
  const transcript = done.transcript ?? (await transcriptionStage(run, providers.transcription, job.filePath));

  let title = job.title;
  if (done.summaryMarkdown === null) {
    await run.startStage("summary", 55);
    const summary = await generateSummary(asker("summary"), transcript);
    title = summary.title;
    await run.commitStage("summary", { title, progress: 70 }, { summaryMarkdown: summary.summaryMarkdown, participants: summary.participants });
    await writeFileAtomic(path.join(outputDir(job.id), "summary.md"), summary.summaryMarkdown);
  }

  if (done.actionItemsExtractedAt === null) {
    await run.startStage("action_items", 70);
    const items = await generateActionItems(asker("action_items"), transcript);
    await run.commitStage("action_items", { progress: 85 }, { actionItemsExtractedAt: new Date() }, async (tx) => {
      await tx.actionItem.deleteMany({ where: { jobId: job.id } });
      await tx.actionItem.createMany({ data: items.map((item, position) => ({ ...item, jobId: job.id, position })) });
    });
  }

  if (done.mindMapMarkdown === null) {
    await run.startStage("mind_map", 85);
    const mindMap = await generateMindMap(asker("mind_map"), transcript, title);
    await run.commitStage("mind_map", { progress: 99 }, { mindMapMarkdown: mindMap });
    await writeFileAtomic(path.join(outputDir(job.id), "mindmap.md"), mindMap);
  }
}

/** Sets `completed` and creates the single UsageEntry in one transaction (PRD §8). */
async function complete(run: Run): Promise<void> {
  const rows = Object.values(await loadAiRows()).filter((r) => r !== null);
  await run.write({ status: "completed", stage: "mind_map", progress: 100, finishedAt: new Date(), errorCode: null, errorMessage: null }, async (tx) => {
    const job = await tx.job.findUniqueOrThrow({ where: { id: run.jobId }, include: { result: true } });
    const entry = await tx.usageEntry.create({
      data: {
        jobId: job.id,
        userId: job.userId,
        providerUsed: job.providerUsed ?? "PRIMARY",
        audioDurationSec: job.audioDurationSec ?? 0,
        inputTokens: job.result?.inputTokens ?? 0,
        outputTokens: job.result?.outputTokens ?? 0,
        estimatedCostUsd: estimateCost(run.stageProviders, rows),
      },
    });
    // Only completed notes reach this point, so failed ones never use quota.
    await chargeUsage(tx, { usageEntryId: entry.id, userId: job.userId, seconds: entry.audioDurationSec, uploadedAt: job.createdAt });
    await tx.job.update({ where: { id: job.id }, data: { runId: null } });
  });
}

export async function processPipelineJob(jobId: string, shutdown: AbortSignal): Promise<void> {
  const run = new Run(jobId, shutdown);

  // Atomic claim: duplicate or outdated queue entries do nothing.
  const claimed = await db.job.updateMany({
    where: { id: jobId, status: "queued" },
    data: { status: "processing", runId: run.runId, heartbeatAt: new Date(), errorCode: null, errorMessage: null },
  });
  if (!claimed.count) return;

  const heartbeat = setInterval(() => {
    run.write().catch((e) => log("heartbeat", `job ${jobId}`, e));
  }, HEARTBEAT_MS);

  try {
    await db.job.updateMany({ where: { id: jobId, runId: run.runId, startedAt: null }, data: { startedAt: new Date() } });
    log("pipeline", `job ${jobId} started`);
    await runStages(run);
    await complete(run);
    log("pipeline", `job ${jobId} completed`);
    await afterFinalState(jobId);
  } catch (e) {
    if (e instanceof StaleRunError || run.signal.reason instanceof StaleRunError) {
      log("pipeline", `job ${jobId}: run superseded, stopping`);
      return;
    }
    const owned = { id: jobId, runId: run.runId, status: "processing" as const };

    if (shutdown.aborted) {
      // Redeploy: hand the job back without consuming a retry.
      const { count } = await db.job.updateMany({ where: owned, data: { status: "queued", runId: null } });
      if (count) await enqueuePipeline(jobId);
      log("pipeline", `job ${jobId} returned to the queue for shutdown`);
      return;
    }

    const error = toPipelineError(e);
    log("pipeline", `job ${jobId} attempt failed: ${error.code}`, e);
    const job = await db.job.findUnique({ where: { id: jobId }, select: { retryCount: true } });

    if (error.transient && job && job.retryCount < MAX_RETRIES) {
      const { count } = await db.job.updateMany({
        where: owned,
        data: { status: "queued", runId: null, retryCount: { increment: 1 }, errorCode: error.code, errorMessage: error.message },
      });
      if (count) throw new RetryLater(BASE_BACKOFF_MS * 2 ** job.retryCount);
      return;
    }
    await failJob(owned, error);
    throw new UnrecoverableError(error.code);
  } finally {
    clearInterval(heartbeat);
  }
}

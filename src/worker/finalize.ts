// Terminal states: failure marking, result emails, cost estimate and cleanup.
import { Prisma, type AiProviderConfig } from "@prisma/client";
import type { PipelineError } from "../shared/ai/errors";
import { env } from "../shared/config/env";
import { db } from "../shared/db";
import { sendEmail } from "../shared/email/send";
import { failureEmail, successEmail } from "../shared/email/templates";
import { removeDir, workDir } from "../shared/storage";
import { log } from "./log";

export interface RoleUsage {
  inputTokens: number;
  outputTokens: number;
  audioSec: number;
}

export interface StageRecord {
  role: "PRIMARY" | "FALLBACK";
  host: string;
  model: string;
  usage?: Partial<Record<"PRIMARY" | "FALLBACK", RoleUsage>>;
}

export type StageProviders = Partial<Record<string, StageRecord>>;

/** Each call is priced with the rates of the provider that served it; unset rates count as 0. */
export function estimateCost(stages: StageProviders, rows: Pick<AiProviderConfig, "role" | "pricePerAudioMinuteUsd" | "pricePer1mInputTokensUsd" | "pricePer1mOutputTokensUsd">[]): Prisma.Decimal {
  let total = new Prisma.Decimal(0);
  for (const record of Object.values(stages)) {
    for (const [role, usage] of Object.entries(record?.usage ?? {})) {
      const rates = rows.find((r) => r.role === role);
      if (!rates || !usage) continue;
      total = total
        .plus(new Prisma.Decimal(rates.pricePerAudioMinuteUsd ?? 0).times(usage.audioSec).dividedBy(60))
        .plus(new Prisma.Decimal(rates.pricePer1mInputTokensUsd ?? 0).times(usage.inputTokens).dividedBy(1_000_000))
        .plus(new Prisma.Decimal(rates.pricePer1mOutputTokensUsd ?? 0).times(usage.outputTokens).dividedBy(1_000_000));
    }
  }
  return total.toDecimalPlaces(6);
}

/** Result email plus work-file cleanup. Problems are logged and never change job status. */
export async function afterFinalState(jobId: string): Promise<void> {
  try {
    const job = await db.job.findUnique({ where: { id: jobId }, include: { user: true } });
    if (job && (job.status === "completed" || job.status === "failed")) {
      const url = `${env.appUrl()}/notes/${job.id}`;
      const type = job.status === "completed" ? "RESULT_SUCCESS" : "RESULT_FAILURE";
      const message =
        job.status === "completed"
          ? successEmail(job.user.email, job.title, url)
          : failureEmail(job.user.email, job.originalFilename, job.errorMessage ?? "Processing failed.", url);
      const outcome = await sendEmail(message, { type, userId: job.userId, jobId: job.id, dedupeKey: `${type}:${job.id}` });
      if (outcome.status === "FAILED") log("email", `result email failed for job ${job.id}: ${outcome.error}`);
    }
  } catch (e) {
    log("email", `result email error for job ${jobId}`, e);
  }
  await removeDir(workDir(jobId)).catch((e) => log("cleanup", `work files for job ${jobId}`, e));
}

/** Marks the job failed only if `where` still matches, so a newer run is never overwritten. */
export async function failJob(where: Prisma.JobWhereInput & { id: string }, error: PipelineError): Promise<boolean> {
  const { count } = await db.job.updateMany({
    where,
    data: { status: "failed", errorCode: error.code, errorMessage: error.message, finishedAt: new Date(), runId: null },
  });
  if (count) await afterFinalState(where.id);
  return count > 0;
}

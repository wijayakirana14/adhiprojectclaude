export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { HttpError, json, noContent, notFound, route } from "../../_lib/http";
import { requireUser } from "../../_lib/session";
import { db } from "@/shared/db";
import { outputDir, removeDir, uploadDir, workDir } from "@/shared/storage";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  // Another user's job is indistinguishable from a missing one.
  const job = await db.job.findFirst({
    where: { id, userId: user.id },
    include: { result: true, actionItems: { orderBy: { position: "asc" } } },
  });
  if (!job) throw notFound("Note not found.");
  return json({
    job: {
      id: job.id,
      title: job.title,
      originalFilename: job.originalFilename,
      mimeType: job.mimeType,
      fileSizeBytes: job.fileSizeBytes,
      audioDurationSec: job.audioDurationSec,
      status: job.status,
      stage: job.stage,
      progress: job.progress,
      retryCount: job.retryCount,
      errorCode: job.errorCode,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt.toISOString(),
      finishedAt: job.finishedAt?.toISOString() ?? null,
    },
    result: {
      transcript: job.result?.transcript ?? null,
      summaryMarkdown: job.result?.summaryMarkdown ?? null,
      mindMapMarkdown: job.result?.mindMapMarkdown ?? null,
      participants: job.result?.participants ?? [],
      transcriptStarts: job.result?.transcriptStarts ?? [],
    },
    actionItems: job.actionItems.map(({ id: itemId, position, text, assignee, dueText, isDone }) => ({
      id: itemId,
      position,
      text,
      assignee,
      dueText,
      isDone,
    })),
  });
});

export const DELETE = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const job = await db.job.findFirst({ where: { id, userId: user.id }, select: { id: true, status: true } });
  if (!job) throw notFound("Note not found.");
  // A running job would keep writing files after they were removed.
  if (job.status !== "completed" && job.status !== "failed") {
    throw new HttpError(409, "NOTE_IN_PROGRESS", "This note is still being processed.");
  }
  // Files go first: if that fails, the note is still listed and the user can try again.
  await Promise.all([uploadDir(job.id), outputDir(job.id), workDir(job.id)].map(removeDir));
  await db.job.deleteMany({ where: { id: job.id, userId: user.id } });
  return noContent();
});

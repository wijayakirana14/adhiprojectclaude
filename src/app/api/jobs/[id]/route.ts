export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, notFound, route } from "../../_lib/http";
import { requireUser } from "../../_lib/session";
import { db } from "@/shared/db";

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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { createId } from "@paralleldrive/cuid2";
import { HttpError, json, pageArgs, pageParams, route, toPage } from "../_lib/http";
import { requireUser } from "../_lib/session";
import { drainBody, receiveUpload } from "../_lib/upload";
import { env } from "@/shared/config/env";
import { isAiReady } from "@/shared/config/loaders";
import { db } from "@/shared/db";
import { enqueuePipeline, withTimeout } from "@/shared/queue";
import { removeDir, uploadDir } from "@/shared/storage";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const page = pageParams(req);
  const rows = await db.job.findMany({
    where: { userId: user.id },
    select: { id: true, title: true, status: true, createdAt: true, audioDurationSec: true },
    ...pageArgs(page),
  });
  return json(toPage(rows, page.limit, (j) => ({ ...j, createdAt: j.createdAt.toISOString() })));
});

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const maxBytes = env.maxUploadSize();
  if (!(await isAiReady())) {
    await drainBody(req, maxBytes * 2);
    throw new HttpError(503, "AI_NOT_CONFIGURED", "Uploads are paused until processing is set up.");
  }

  const jobId = createId();
  const dir = uploadDir(jobId);
  try {
    const file = await receiveUpload(req, dir, maxBytes);
    await db.job.create({
      data: {
        id: jobId,
        userId: user.id,
        title: file.originalFilename,
        originalFilename: file.originalFilename,
        mimeType: file.mimeType,
        fileSizeBytes: file.sizeBytes,
        filePath: file.filePath,
      },
    });
  } catch (e) {
    await removeDir(dir);
    throw e;
  }

  try {
    await withTimeout(enqueuePipeline(jobId));
  } catch {
    await db.job.deleteMany({ where: { id: jobId } });
    await removeDir(dir);
    throw new HttpError(503, "QUEUE_UNAVAILABLE", "We can't queue your file right now. Please try again shortly.");
  }
  return json({ jobId }, 202);
});

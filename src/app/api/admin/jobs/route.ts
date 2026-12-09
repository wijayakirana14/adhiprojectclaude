export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { JobStatus } from "@prisma/client";
import { json, pageArgs, pageParams, route, toPage } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";
import type { AdminJobItem } from "@/shared/contracts/api";
import { db } from "@/shared/db";

type Providers = NonNullable<AdminJobItem["stageProviders"]>;

export const GET = route(async (req) => {
  await requireAdmin(req);
  const page = pageParams(req);
  const status = req.nextUrl.searchParams.get("status");
  // Admins never see note content, so titles, filenames and results are not selected (PRD §3).
  const rows = await db.job.findMany({
    where: status && status in JobStatus ? { status: status as JobStatus } : {},
    select: {
      id: true, status: true, stage: true, audioDurationSec: true, providerUsed: true, retryCount: true, watchdogCount: true,
      errorCode: true, errorMessage: true, createdAt: true, startedAt: true, finishedAt: true, stageProviders: true,
      user: { select: { email: true } },
    },
    ...pageArgs(page),
  });
  return json(
    toPage(rows, page.limit, ({ user, startedAt, finishedAt, createdAt, stageProviders, ...job }): AdminJobItem => ({
      ...job,
      userEmail: user.email,
      createdAt: createdAt.toISOString(),
      processingTimeSec: startedAt && finishedAt ? Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000) : null,
      stageProviders: stageProviders
        ? Object.fromEntries(
            Object.entries(stageProviders as unknown as Providers).map(([stage, p]) => [stage, { role: p.role, host: p.host, model: p.model }]),
          )
        : null,
    })),
  );
});

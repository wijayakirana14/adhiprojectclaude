export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { Prisma } from "@prisma/client";
import { HttpError, json, route } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";
import { db } from "@/shared/db";

function parseDay(value: string): Date {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime())) {
    throw new HttpError(400, "VALIDATION_ERROR", "Dates must look like 2026-01-31.");
  }
  return date;
}

const minutes = (seconds: number) => Math.round(seconds / 6) / 10;

export const GET = route(async (req) => {
  await requireAdmin(req);
  const now = new Date();
  const fromParam = req.nextUrl.searchParams.get("from");
  const toParam = req.nextUrl.searchParams.get("to");
  const from = fromParam ? parseDay(fromParam) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  // `to` is inclusive: everything before the following midnight.
  const end = toParam
    ? new Date(parseDay(toParam).getTime() + 86_400_000)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const groups = await db.usageEntry.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: from, lt: end } },
    _count: { _all: true },
    _sum: { audioDurationSec: true, estimatedCostUsd: true },
  });
  const users = await db.user.findMany({ where: { id: { in: groups.map((g) => g.userId) } }, select: { id: true, email: true } });
  const emails = new Map(users.map((u) => [u.id, u.email]));

  let jobCount = 0;
  let seconds = 0;
  let cost = new Prisma.Decimal(0);
  const items = groups
    .map((g) => {
      jobCount += g._count._all;
      seconds += g._sum.audioDurationSec ?? 0;
      cost = cost.plus(g._sum.estimatedCostUsd ?? 0);
      return {
        userId: g.userId,
        userEmail: emails.get(g.userId) ?? "",
        jobCount: g._count._all,
        audioMinutes: minutes(g._sum.audioDurationSec ?? 0),
        estimatedCostUsd: (g._sum.estimatedCostUsd ?? new Prisma.Decimal(0)).toFixed(6),
      };
    })
    .sort((a, b) => b.jobCount - a.jobCount || a.userEmail.localeCompare(b.userEmail));

  return json({ items, totals: { jobCount, audioMinutes: minutes(seconds), estimatedCostUsd: cost.toFixed(6) } });
});

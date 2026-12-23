// Reads and charges a user's recording quota. Balances are always summed from QuotaCharge,
// so there is no counter that could drift.
import type { PlanGrant, Prisma } from "@prisma/client";
import type { GrantView } from "../contracts/api";
import { allocate, FREE_QUOTA_SEC, freeMonth, freeMonthEnd, grantStatus, type QuotaSource } from "./plans";

type Tx = Prisma.TransactionClient;

/** Serialises quota decisions for one user until the transaction ends. */
export async function lockUser(tx: Tx, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR NO KEY UPDATE`;
}

export async function usedByGrant(tx: Tx, grantIds: string[]): Promise<Map<string, number>> {
  const sums = await tx.quotaCharge.groupBy({ by: ["grantId"], where: { grantId: { in: grantIds } }, _sum: { seconds: true } });
  return new Map(sums.map((s) => [s.grantId!, s._sum.seconds ?? 0]));
}

async function loadSources(tx: Tx, userId: string, at: Date): Promise<{ freeUsedSec: number; sources: QuotaSource[] }> {
  const grants = await tx.planGrant.findMany({ where: { userId, cancelledAt: null, startsAt: { lte: at }, expiresAt: { gt: at } } });
  const used = await usedByGrant(tx, grants.map((g) => g.id));
  const free = await tx.quotaCharge.aggregate({ where: { userId, freeMonth: freeMonth(at) }, _sum: { seconds: true } });
  const freeUsedSec = free._sum.seconds ?? 0;
  return {
    freeUsedSec,
    sources: [
      { grantId: null, remainingSec: Math.max(0, FREE_QUOTA_SEC - freeUsedSec), expiresAt: freeMonthEnd(at) },
      ...grants.map((g) => ({ grantId: g.id, remainingSec: Math.max(0, g.quotaSec - (used.get(g.id) ?? 0)), expiresAt: g.expiresAt })),
    ],
  };
}

export interface Quota {
  freeUsedSec: number;
  /** Time held by recordings that are still queued or processing. */
  reservedSec: number;
  availableSec: number;
}

export async function loadQuota(tx: Tx, userId: string, now = new Date()): Promise<Quota> {
  const { freeUsedSec, sources } = await loadSources(tx, userId, now);
  const running = await tx.job.aggregate({ where: { userId, status: { in: ["queued", "processing"] } }, _sum: { audioDurationSec: true } });
  const reservedSec = running._sum.audioDurationSec ?? 0;
  const total = sources.reduce((n, s) => n + s.remainingSec, 0);
  return { freeUsedSec, reservedSec, availableSec: Math.max(0, total - reservedSec) };
}

/** Books a completed note. `uploadedAt` decides the quota, so a note never loses a plan that expired while it was queued. */
export async function chargeUsage(tx: Tx, entry: { usageEntryId: string; userId: string; seconds: number; uploadedAt: Date }): Promise<void> {
  if (entry.seconds <= 0) return;
  await lockUser(tx, entry.userId);
  const { sources } = await loadSources(tx, entry.userId, entry.uploadedAt);
  await tx.quotaCharge.createMany({
    data: allocate(sources, entry.seconds).map(({ grantId, seconds }) => ({
      userId: entry.userId,
      usageEntryId: entry.usageEntryId,
      grantId,
      freeMonth: grantId ? null : freeMonth(entry.uploadedAt),
      seconds,
    })),
  });
}

export function toGrantView(grant: PlanGrant, usedSec: number, now = new Date()): GrantView {
  return {
    id: grant.id,
    plan: grant.plan,
    priceIdr: grant.priceIdr,
    quotaSec: grant.quotaSec,
    usedSec,
    startsAt: grant.startsAt.toISOString(),
    expiresAt: grant.expiresAt.toISOString(),
    createdAt: grant.createdAt.toISOString(),
    status: grantStatus({ ...grant, usedSec }, now),
  };
}

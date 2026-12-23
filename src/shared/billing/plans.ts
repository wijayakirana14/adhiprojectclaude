// Plan catalogue and pure quota rules. No runtime imports, so the browser can use it too.
import type { GrantStatus, PlanCode } from "../contracts/api";

const HOUR = 3600;
const DAY_MS = 86_400_000;

export interface Plan {
  priceIdr: number;
  quotaSec: number;
  days: number;
}

export const FREE_QUOTA_SEC = HOUR;

export const PLANS: Record<PlanCode, Plan> = {
  PACK: { priceIdr: 25_000, quotaSec: 5 * HOUR, days: 90 },
  PERSONAL: { priceIdr: 49_000, quotaSec: 10 * HOUR, days: 30 },
  PRO: { priceIdr: 119_000, quotaSec: 25 * HOUR, days: 30 },
};

export const PLAN_CODES = Object.keys(PLANS) as [PlanCode, ...PlanCode[]];

export const planExpiry = (plan: PlanCode, startsAt: Date) => new Date(startsAt.getTime() + PLANS[plan].days * DAY_MS);

// The free quota follows calendar months in Jakarta (UTC+7, no daylight saving).
const JAKARTA_MS = 7 * HOUR * 1000;

export const freeMonth = (at: Date) => new Date(at.getTime() + JAKARTA_MS).toISOString().slice(0, 7);

export function freeMonthEnd(at: Date): Date {
  const local = new Date(at.getTime() + JAKARTA_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1) - JAKARTA_MS);
}

export interface QuotaSource {
  /** Null for the free monthly quota. */
  grantId: string | null;
  remainingSec: number;
  expiresAt: Date;
}

export interface Allocation {
  grantId: string | null;
  seconds: number;
}

/**
 * Takes the time from whatever expires first. Anything beyond the quota is booked on the free
 * month: the upload check prevents it, except when a plan is cancelled while a note is processing.
 */
export function allocate(sources: QuotaSource[], seconds: number): Allocation[] {
  const taken = new Map<string | null, number>();
  let left = seconds;
  for (const source of [...sources].sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())) {
    const take = Math.min(left, Math.max(0, source.remainingSec));
    if (take > 0) taken.set(source.grantId, take);
    left -= take;
  }
  if (left > 0) taken.set(null, (taken.get(null) ?? 0) + left);
  return [...taken].map(([grantId, s]) => ({ grantId, seconds: s }));
}

export function grantStatus(
  grant: { startsAt: Date; expiresAt: Date; cancelledAt: Date | null; quotaSec: number; usedSec: number },
  now: Date,
): GrantStatus {
  if (grant.cancelledAt) return "cancelled";
  if (grant.usedSec >= grant.quotaSec) return "used";
  if (grant.expiresAt <= now) return "expired";
  return grant.startsAt > now ? "upcoming" : "active";
}

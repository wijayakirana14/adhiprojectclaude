export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, route } from "../_lib/http";
import { requireUser } from "../_lib/session";
import type { BillingResponse } from "@/shared/contracts/api";
import { FREE_QUOTA_SEC, freeMonthEnd } from "@/shared/billing/plans";
import { loadQuota, toGrantView, usedByGrant } from "@/shared/billing/quota";
import { env } from "@/shared/config/env";
import { db } from "@/shared/db";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const now = new Date();
  const quota = await loadQuota(db, user.id, now);
  const grants = await db.planGrant.findMany({ where: { userId: user.id }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 });
  const used = await usedByGrant(db, grants.map((g) => g.id));
  const body: BillingResponse = {
    free: { limitSec: FREE_QUOTA_SEC, usedSec: Math.min(FREE_QUOTA_SEC, quota.freeUsedSec), resetsAt: freeMonthEnd(now).toISOString() },
    reservedSec: quota.reservedSec,
    availableSec: quota.availableSec,
    grants: grants.map((g) => toGrantView(g, used.get(g.id) ?? 0, now)),
    contact: env.billingContact(),
  };
  return json(body);
});

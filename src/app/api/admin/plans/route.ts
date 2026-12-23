export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { emailSchema, HttpError, json, pageArgs, pageParams, readJson, route, toPage } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";
import { PLAN_CODES, planExpiry, PLANS } from "@/shared/billing/plans";
import { lockUser, toGrantView, usedByGrant } from "@/shared/billing/quota";
import { db } from "@/shared/db";

export const GET = route(async (req) => {
  await requireAdmin(req);
  const page = pageParams(req);
  const rows = await db.planGrant.findMany({ include: { user: { select: { email: true } } }, ...pageArgs(page) });
  const used = await usedByGrant(db, rows.map((r) => r.id));
  return json(toPage(rows, page.limit, (r) => ({ ...toGrantView(r, used.get(r.id) ?? 0), userEmail: r.user.email, note: r.note })));
});

const grantSchema = z.object({
  email: emailSchema,
  plan: z.enum(PLAN_CODES),
  /** Starts a renewal when the running monthly plan ends, so no paid days are lost. */
  afterCurrent: z.boolean().default(false),
  note: z.string().trim().max(200).optional(),
});

export const POST = route(async (req) => {
  const admin = await requireAdmin(req);
  const input = await readJson(req, grantSchema);
  const user = await db.user.findUnique({ where: { email: input.email }, select: { id: true, email: true } });
  if (!user) throw new HttpError(404, "USER_NOT_FOUND", "No account uses this email address. The user has to sign in once first.");

  const grant = await db.$transaction(async (tx) => {
    await lockUser(tx, user.id);
    const now = new Date();
    const last = input.afterCurrent
      ? await tx.planGrant.findFirst({
          where: { userId: user.id, cancelledAt: null, plan: { not: "PACK" }, expiresAt: { gt: now } },
          orderBy: { expiresAt: "desc" },
        })
      : null;
    const startsAt = last?.expiresAt ?? now;
    return tx.planGrant.create({
      data: {
        userId: user.id,
        plan: input.plan,
        quotaSec: PLANS[input.plan].quotaSec,
        priceIdr: PLANS[input.plan].priceIdr,
        startsAt,
        expiresAt: planExpiry(input.plan, startsAt),
        note: input.note || null,
        createdById: admin.id,
      },
    });
  });
  return json({ grant: { ...toGrantView(grant, 0), userEmail: user.email, note: grant.note } }, 201);
});

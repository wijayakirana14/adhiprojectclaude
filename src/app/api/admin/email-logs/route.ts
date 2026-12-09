export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { EmailStatus, EmailType } from "@prisma/client";
import { json, pageArgs, pageParams, route, toPage } from "../../_lib/http";
import { requireAdmin } from "../../_lib/session";
import { db } from "@/shared/db";

export const GET = route(async (req) => {
  await requireAdmin(req);
  const page = pageParams(req);
  const type = req.nextUrl.searchParams.get("type");
  const status = req.nextUrl.searchParams.get("status");
  const rows = await db.emailLog.findMany({
    where: {
      ...(type && type in EmailType ? { type: type as EmailType } : {}),
      ...(status && status in EmailStatus ? { status: status as EmailStatus } : {}),
    },
    select: { id: true, type: true, toEmail: true, status: true, providerMessageId: true, errorMessage: true, createdAt: true },
    ...pageArgs(page),
  });
  return json(toPage(rows, page.limit, (r) => ({ ...r, createdAt: r.createdAt.toISOString() })));
});

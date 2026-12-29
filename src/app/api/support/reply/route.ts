export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, HttpError, json, notFound, readJson } from "../../_lib/http";
import { env } from "@/shared/config/env";
import { db } from "@/shared/db";
import { HUMAN_MS, secretMatches, SUPPORT_SECRET_HEADER } from "@/shared/support";

const input = z.object({
  threadId: z.string().min(1).max(64),
  message: z.string().trim().min(1).max(4096),
  externalId: z.string().min(1).max(100),
});

/** A Telegram reply arriving through n8n. Authorised by the shared secret, so the Origin check does not apply. */
export async function POST(req: NextRequest) {
  try {
    const config = env.support();
    if (!config || !secretMatches(req.headers.get(SUPPORT_SECRET_HEADER), config.secret)) {
      throw new HttpError(401, "UNAUTHORIZED", "Invalid credentials.");
    }
    const { threadId, message, externalId } = await readJson(req, input);
    if (!(await db.supportThread.findUnique({ where: { id: threadId } }))) throw notFound();
    await db.$transaction([
      db.supportMessage.createMany({ data: [{ threadId, sender: "TEAM", body: message, externalId }], skipDuplicates: true }),
      db.supportThread.update({ where: { id: threadId }, data: { humanUntil: new Date(Date.now() + HUMAN_MS) } }),
    ]);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e, "POST /api/support/reply");
  }
}

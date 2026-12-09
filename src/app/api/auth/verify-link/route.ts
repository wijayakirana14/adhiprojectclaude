export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { HttpError, readJson, route } from "../../_lib/http";
import { signIn } from "../../_lib/login";
import { sha256 } from "@/shared/crypto";
import { db } from "@/shared/db";

const expired = () => new HttpError(410, "LINK_EXPIRED", "This link has expired or was already used.");

export const POST = route(async (req) => {
  const { token } = await readJson(req, z.object({ token: z.string().max(200) }));
  const row = await db.loginToken.findUnique({ where: { linkTokenHash: sha256(token) } });
  if (!row) throw expired();
  const consumed = await db.loginToken.updateMany({
    where: { id: row.id, consumedAt: null, expiresAt: { gt: new Date() } },
    data: { consumedAt: new Date() },
  });
  if (!consumed.count) throw expired();
  return signIn(row.email);
});

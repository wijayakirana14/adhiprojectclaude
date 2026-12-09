export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import argon2 from "argon2";
import { z } from "zod";
import { HttpError, json, readJson, route } from "../../../_lib/http";
import { startAdminSession } from "../../../_lib/session";
import { db } from "@/shared/db";

// Verified when the email is unknown so both failures take the same time.
let dummyHash: Promise<string> | undefined;

export const POST = route(async (req) => {
  const { email, password } = await readJson(req, z.object({ email: z.string().max(254), password: z.string().max(1000) }));
  const admin = await db.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
  const hash = admin?.passwordHash ?? (await (dummyHash ??= argon2.hash("unused-placeholder-password", { type: argon2.argon2id })));
  const valid = await argon2.verify(hash, password);
  if (!admin || !valid) throw new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");

  await db.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  const res = json({ admin: { id: admin.id, email: admin.email } });
  await startAdminSession(res, admin.id);
  return res;
});

// Two independent auth paths: separate cookies, tables and guards (PRD §3, §12).
import type { NextRequest, NextResponse } from "next/server";
import { randomToken, sha256 } from "@/shared/crypto";
import { db } from "@/shared/db";
import { HttpError } from "./http";

const USER_COOKIE = "an_user";
const ADMIN_COOKIE = "an_admin";
const USER_TTL_SEC = 30 * 24 * 3600;
const ADMIN_TTL_SEC = 8 * 3600;

const base = { httpOnly: true, secure: true, path: "/" } as const;
const unauthorized = (message: string) => new HttpError(401, "UNAUTHORIZED", message);

export async function startUserSession(res: NextResponse, userId: string): Promise<void> {
  const token = randomToken();
  await db.userSession.create({ data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + USER_TTL_SEC * 1000) } });
  res.cookies.set(USER_COOKIE, token, { ...base, sameSite: "lax", maxAge: USER_TTL_SEC });
}

export async function requireUser(req: NextRequest): Promise<{ id: string; email: string }> {
  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token
    ? await db.userSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } })
    : null;
  if (!session || session.expiresAt <= new Date()) throw unauthorized("Please sign in.");
  return { id: session.user.id, email: session.user.email };
}

export async function endUserSession(req: NextRequest, res: NextResponse): Promise<void> {
  const token = req.cookies.get(USER_COOKIE)?.value;
  if (token) await db.userSession.deleteMany({ where: { tokenHash: sha256(token) } });
  res.cookies.set(USER_COOKIE, "", { ...base, sameSite: "lax", maxAge: 0 });
}

export async function startAdminSession(res: NextResponse, adminId: string): Promise<void> {
  const token = randomToken();
  await db.adminSession.create({ data: { adminId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ADMIN_TTL_SEC * 1000) } });
  res.cookies.set(ADMIN_COOKIE, token, { ...base, sameSite: "strict", maxAge: ADMIN_TTL_SEC });
}

export async function requireAdmin(req: NextRequest): Promise<{ id: string; email: string }> {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const session = token
    ? await db.adminSession.findUnique({ where: { tokenHash: sha256(token) }, include: { admin: true } })
    : null;
  if (!session || session.expiresAt <= new Date()) throw unauthorized("Please sign in as admin.");
  return { id: session.admin.id, email: session.admin.email };
}

export async function endAdminSession(req: NextRequest, res: NextResponse): Promise<void> {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  res.cookies.set(ADMIN_COOKIE, "", { ...base, sameSite: "strict", maxAge: 0 });
}

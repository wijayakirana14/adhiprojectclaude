export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { emailSchema, HttpError, readJson, route } from "../../_lib/http";
import { signIn } from "../../_lib/login";
import { hashOtp, safeEqualHex } from "@/shared/crypto";
import { db } from "@/shared/db";

const MAX_ATTEMPTS = 5;
const expired = (message = "This code has expired or was already used.") => new HttpError(410, "CODE_EXPIRED", message);

export const POST = route(async (req) => {
  const { email, code } = await readJson(req, z.object({ email: emailSchema, code: z.string().trim().max(20) }));

  const latest = await db.loginToken.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
  if (!latest) throw expired();

  // Count the attempt atomically before comparing, so parallel guesses can't exceed the cap.
  let attempt;
  try {
    attempt = await db.loginToken.update({
      where: { id: latest.id, consumedAt: null, attemptCount: { lt: MAX_ATTEMPTS }, expiresAt: { gt: new Date() } },
      data: { attemptCount: { increment: 1 } },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") throw expired();
    throw e;
  }

  if (!safeEqualHex(hashOtp(code), attempt.otpHash)) {
    const attemptsLeft = MAX_ATTEMPTS - attempt.attemptCount;
    if (attemptsLeft <= 0) throw expired("Too many attempts. Request a new code.");
    throw new HttpError(400, "INVALID_CODE", "That code isn't right.", { attemptsLeft });
  }

  const consumed = await db.loginToken.updateMany({ where: { id: attempt.id, consumedAt: null }, data: { consumedAt: new Date() } });
  if (!consumed.count) throw expired();
  return signIn(email);
});

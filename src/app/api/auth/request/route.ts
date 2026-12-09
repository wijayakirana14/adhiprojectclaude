export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { emailSchema, HttpError, json, readJson, route } from "../../_lib/http";
import { env } from "@/shared/config/env";
import { loadEmailSettings, type EmailSettings } from "@/shared/config/loaders";
import { DecryptError, generateOtp, hashOtp, randomToken, sha256 } from "@/shared/crypto";
import { db } from "@/shared/db";
import { sendEmail } from "@/shared/email/send";
import { loginEmail } from "@/shared/email/templates";

const TOKEN_TTL_MS = 10 * 60_000;
const COOLDOWN_MS = 60_000;

const notConfigured = () => new HttpError(503, "EMAIL_NOT_CONFIGURED", "Email delivery is not configured.");

export const POST = route(async (req) => {
  const { email } = await readJson(req, z.object({ email: emailSchema }));

  let settings: EmailSettings | null;
  try {
    settings = await loadEmailSettings();
  } catch (e) {
    if (e instanceof DecryptError) throw notConfigured();
    throw e;
  }
  if (!settings) throw notConfigured();

  const linkToken = randomToken();
  const code = generateOtp();

  const token = await db.$transaction(async (tx) => {
    // Serializes concurrent requests for one address so the cooldown can't be raced.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${email}))`;
    const recent = await tx.loginToken.findFirst({
      where: { email, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
    });
    if (recent) throw new HttpError(429, "RESEND_COOLDOWN", "Please wait a minute before requesting another code.");
    // A new request invalidates earlier ones.
    await tx.loginToken.updateMany({ where: { email, consumedAt: null }, data: { consumedAt: new Date() } });
    return tx.loginToken.create({
      data: { email, linkTokenHash: sha256(linkToken), otpHash: hashOtp(code), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
    });
  });

  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  const link = `${env.appUrl()}/auth/verify#token=${linkToken}`;
  const outcome = await sendEmail(loginEmail(email, link, code), { type: "LOGIN", userId: user?.id, settings });
  if (outcome.status !== "SENT") {
    // Nothing was delivered, so don't make the person wait out the cooldown.
    await db.loginToken.deleteMany({ where: { id: token.id } });
    throw new HttpError(502, "EMAIL_SEND_FAILED", "We couldn't send the email.");
  }
  return json({ ok: true });
});

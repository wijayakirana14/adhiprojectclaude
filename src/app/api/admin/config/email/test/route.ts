export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { emailSchema, HttpError, json, readJson, route } from "../../../../_lib/http";
import { requireAdmin } from "../../../../_lib/session";
import { loadEmailSettings, type EmailSettings } from "@/shared/config/loaders";
import { DecryptError } from "@/shared/crypto";
import { sendEmail } from "@/shared/email/send";
import { testEmail } from "@/shared/email/templates";

export const POST = route(async (req) => {
  await requireAdmin(req);
  const { to } = await readJson(req, z.object({ to: emailSchema }));

  let settings: EmailSettings | null;
  try {
    settings = await loadEmailSettings();
  } catch (e) {
    if (e instanceof DecryptError) throw new HttpError(503, "EMAIL_NOT_CONFIGURED", e.message);
    throw e;
  }
  if (!settings) throw new HttpError(503, "EMAIL_NOT_CONFIGURED", "Save a Resend configuration first.");

  const outcome = await sendEmail(testEmail(to), { type: "TEST", settings });
  if (outcome.status !== "SENT") {
    throw new HttpError(502, "EMAIL_SEND_FAILED", outcome.status === "FAILED" ? outcome.error : "The email was not sent.");
  }
  return json({ status: "SENT", providerMessageId: outcome.providerMessageId });
});

// Every send is recorded in EmailLog (PRD §8). Used by web (login, test) and worker (results).
import { Prisma, type EmailType } from "@prisma/client";
import { loadEmailSettings, type EmailSettings } from "../config/loaders";
import { redact } from "../config/redact";
import { db } from "../db";
import { sendViaResend, type Message } from "./resend";

export interface SendOptions {
  type: EmailType;
  userId?: string | null;
  jobId?: string | null;
  dedupeKey?: string;
  /** Pre-loaded settings; loaded fresh when omitted. */
  settings?: EmailSettings;
}

export type SendOutcome =
  | { status: "SENT"; providerMessageId: string }
  | { status: "FAILED"; error: string }
  | { status: "SKIPPED" };

/** Never throws for delivery problems; database errors still propagate. */
export async function sendEmail(message: Message, options: SendOptions): Promise<SendOutcome> {
  let log: { id: string };
  try {
    log = await db.emailLog.create({
      data: {
        type: options.type,
        toEmail: message.to,
        userId: options.userId ?? null,
        jobId: options.jobId ?? null,
        dedupeKey: options.dedupeKey ?? null,
      },
      select: { id: true },
    });
  } catch (e) {
    // The unique dedupeKey guarantees at most one result email per job and type.
    if (options.dedupeKey && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { status: "SKIPPED" };
    throw e;
  }

  try {
    const settings = options.settings ?? (await loadEmailSettings());
    if (!settings) throw new Error("Email delivery is not configured.");
    const providerMessageId = await sendViaResend(settings, message, options.dedupeKey);
    await db.emailLog.update({ where: { id: log.id }, data: { status: "SENT", providerMessageId } });
    return { status: "SENT", providerMessageId };
  } catch (e) {
    const error = redact(e instanceof Error ? e.message : "Unknown error");
    await db.emailLog.update({ where: { id: log.id }, data: { status: "FAILED", errorMessage: error } });
    return { status: "FAILED", error };
  }
}

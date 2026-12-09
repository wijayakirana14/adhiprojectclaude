import { redact } from "../config/redact";
import type { EmailSettings } from "../config/loaders";

export interface Message {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Returns the Resend message id; throws with a redacted reason otherwise. */
export async function sendViaResend(settings: EmailSettings, message: Message, idempotencyKey?: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: `${settings.senderName} <${settings.senderEmail}>`,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("Could not reach Resend.");
  }
  const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!response.ok || !body?.id) {
    throw new Error(redact(`${response.status}: ${body?.message ?? "Resend rejected the message"}`, [settings.apiKey]));
  }
  return body.id;
}

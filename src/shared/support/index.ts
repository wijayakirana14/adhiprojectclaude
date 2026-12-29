// Help chat rules (PRD §12): what leaves the app, what may come back, and when a person takes over.
import { z } from "zod";
import type { PlanCode } from "../contracts/api";
import { sha256, safeEqualHex } from "../crypto";

export const SUPPORT_SECRET_HEADER = "x-support-secret";
/** After the last hand-off or team reply the AI answers again. */
export const HUMAN_MS = 12 * 3600_000;
export const MAX_PER_HOUR = 20;
const TIMEOUT_MS = 55_000;

export const isHuman = (humanUntil: Date | null | undefined, now = new Date()) => !!humanUntil && humanUntil > now;

export const secretMatches = (given: string | null, expected: string) => !!given && safeEqualHex(sha256(given), sha256(expected));

export interface SupportRequest {
  threadId: string;
  message: string;
  email: string;
  plan: PlanCode | "FREE";
  /** True: skip the AI and only pass the message on. */
  human: boolean;
  /** Earlier messages, oldest first. */
  history: { sender: "USER" | "AI" | "TEAM"; body: string }[];
}

const answerSchema = z.object({ reply: z.string().trim().max(4000).nullable(), handoff: z.boolean() });
export type SupportAnswer = z.infer<typeof answerSchema>;

/** Throws when n8n is unreachable, refuses, or answers with something unexpected. */
export async function askSupport(config: { url: string; secret: string }, body: SupportRequest): Promise<SupportAnswer> {
  const res = await fetch(config.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", [SUPPORT_SECRET_HEADER]: config.secret },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Support webhook answered ${res.status}`);
  const answer = answerSchema.parse(await res.json());
  if (!answer.reply && !answer.handoff) throw new Error("Support webhook answered without a reply or a hand-off");
  return answer;
}

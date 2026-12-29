export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { HttpError, json, readJson, route } from "../_lib/http";
import { requireUser } from "../_lib/session";
import { SUPPORT_MAX_LENGTH, type SupportView } from "@/shared/contracts/api";
import { lockUser } from "@/shared/billing/quota";
import { env } from "@/shared/config/env";
import { redact } from "@/shared/config/redact";
import { db } from "@/shared/db";
import { askSupport, HUMAN_MS, isHuman, MAX_PER_HOUR } from "@/shared/support";

const VISIBLE = 100;
const CONTEXT = 10;

async function view(userId: string): Promise<SupportView> {
  const thread = await db.supportThread.findUnique({
    where: { userId },
    include: { messages: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: VISIBLE } },
  });
  const messages = (thread?.messages ?? []).reverse();
  const readAt = thread?.readAt;
  return {
    enabled: true,
    messages: messages.map((m) => ({ id: m.id, sender: m.sender, body: m.body, createdAt: m.createdAt.toISOString() })),
    human: isHuman(thread?.humanUntil),
    unread: messages.filter((m) => m.sender !== "USER" && (!readAt || m.createdAt > readAt)).length,
  };
}

export const GET = route(async (req) => {
  const user = await requireUser(req);
  if (!env.support()) return json({ enabled: false, messages: [], human: false, unread: 0 } satisfies SupportView);
  return json(await view(user.id));
});

const input = z.object({ message: z.string().trim().min(1).max(SUPPORT_MAX_LENGTH) });

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const config = env.support();
  if (!config) throw new HttpError(503, "SUPPORT_UNAVAILABLE", "The help chat is not available.");
  const { message } = await readJson(req, input);

  const { thread, history, saved } = await db.$transaction(async (tx) => {
    // Serialises simultaneous sends, so the hourly limit can't be raced.
    await lockUser(tx, user.id);
    const thread = await tx.supportThread.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
    const recent = await tx.supportMessage.count({
      where: { threadId: thread.id, sender: "USER", createdAt: { gt: new Date(Date.now() - 3600_000) } },
    });
    if (recent >= MAX_PER_HOUR) throw new HttpError(429, "SUPPORT_LIMIT", "Too many messages. Please try again in an hour.");
    const history = await tx.supportMessage.findMany({
      where: { threadId: thread.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: CONTEXT,
    });
    const saved = await tx.supportMessage.create({ data: { threadId: thread.id, sender: "USER", body: message } });
    return { thread, history: history.reverse(), saved };
  });

  const now = new Date();
  const grant = await db.planGrant.findFirst({
    where: { userId: user.id, cancelledAt: null, startsAt: { lte: now }, expiresAt: { gt: now } },
    orderBy: { expiresAt: "desc" },
  });

  let answer;
  try {
    answer = await askSupport(config, {
      threadId: thread.id,
      message,
      email: user.email,
      plan: grant?.plan ?? "FREE",
      human: isHuman(thread.humanUntil, now),
      history: history.map((m) => ({ sender: m.sender, body: m.body })),
    });
  } catch (e) {
    // Not delivered: remove it, so the person can send it again.
    await db.supportMessage.deleteMany({ where: { id: saved.id } });
    console.error("[api] support webhook:", e instanceof Error ? redact(`${e.name}: ${e.message}`, [config.secret]) : "unknown error");
    throw new HttpError(502, "SUPPORT_UNAVAILABLE", "Your message could not be delivered. Please try again.");
  }

  await db.$transaction([
    ...(answer.reply ? [db.supportMessage.create({ data: { threadId: thread.id, sender: "AI" as const, body: answer.reply } })] : []),
    ...(answer.handoff
      ? [db.supportThread.update({ where: { id: thread.id }, data: { humanUntil: new Date(Date.now() + HUMAN_MS) } })]
      : []),
  ]);
  return json(await view(user.id));
});

import { db } from "@/shared/db";
import { json } from "./http";
import { startUserSession } from "./session";

/** The user row is created on the first successful verification (PRD §8). */
export const upsertUser = (email: string) =>
  db.user.upsert({
    where: { email },
    update: { lastLoginAt: new Date() },
    create: { email, lastLoginAt: new Date() },
  });

export async function signIn(email: string) {
  const user = await upsertUser(email);
  const res = json({ user: { id: user.id, email: user.email } });
  await startUserSession(res, user.id);
  return res;
}

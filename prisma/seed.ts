// Idempotent seed (PRD §13): creates the first admin, never overwrites a password.
// Creates no AI or email configuration.
import argon2 from "argon2";
import { db } from "../src/shared/db";
import { requireEnv } from "../src/shared/config/env";

async function main() {
  requireEnv(["DATABASE_URL", "APP_SECRET", "ADMIN_EMAIL"], "migrate");
  const email = process.env.ADMIN_EMAIL!.trim().toLowerCase();

  const existing = await db.admin.findUnique({ where: { email } });
  if (existing) {
    console.log("[seed] admin already exists, nothing to do");
    return;
  }

  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD is required and must be at least 12 characters to create the first admin.");
  }
  await db.admin.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash: await argon2.hash(password, { type: argon2.argon2id }) },
  });
  console.log("[seed] admin created");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error("[seed] failed:", e instanceof Error ? e.message : e);
    await db.$disconnect();
    process.exit(1);
  });

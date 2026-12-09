import { PrismaClient } from "@prisma/client";

const globalForDb = globalThis as unknown as { anDb?: PrismaClient };

/** One client per process (survives Next.js hot reload). */
export const db = globalForDb.anDb ?? (globalForDb.anDb = new PrismaClient({ log: ["warn"] }));

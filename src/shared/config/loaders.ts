// Configuration is read from the database on every call and never cached (PRD §7).
import type { AiProviderConfig } from "@prisma/client";
import { decryptSecret, DecryptError } from "../crypto";
import { db } from "../db";

export interface EmailSettings {
  apiKey: string;
  senderName: string;
  senderEmail: string;
}

/** null when unconfigured; throws DecryptError when the stored key is unreadable. */
export async function loadEmailSettings(): Promise<EmailSettings | null> {
  const row = await db.emailConfig.findUnique({ where: { id: "default" } });
  if (!row) return null;
  return { apiKey: decryptSecret(row.apiKeyEncrypted), senderName: row.senderName, senderEmail: row.senderEmail };
}

export async function isEmailReady(): Promise<boolean> {
  try {
    return (await loadEmailSettings()) !== null;
  } catch (e) {
    if (e instanceof DecryptError) return false;
    throw e;
  }
}

export async function isAiReady(): Promise<boolean> {
  const row = await db.aiProviderConfig.findUnique({ where: { role: "PRIMARY" } });
  if (!row) return false;
  try {
    decryptSecret(row.apiKeyEncrypted);
    if (row.textApiKeyEncrypted) decryptSecret(row.textApiKeyEncrypted);
    return true;
  } catch {
    return false;
  }
}

export async function loadAiRows(): Promise<{ primary: AiProviderConfig | null; fallback: AiProviderConfig | null }> {
  const rows = await db.aiProviderConfig.findMany();
  return {
    primary: rows.find((r) => r.role === "PRIMARY") ?? null,
    fallback: rows.find((r) => r.role === "FALLBACK") ?? null,
  };
}

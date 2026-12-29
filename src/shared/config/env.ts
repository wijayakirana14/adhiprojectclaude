// Bootstrap and connectivity only (PRD §10). Values are read lazily so `next build` needs none.
import { DEFAULT_MAX_UPLOAD_SIZE } from "../contracts/api";

export type EnvName = "DATABASE_URL" | "REDIS_URL" | "APP_SECRET" | "APP_URL" | "ADMIN_EMAIL";

export const WEB_ENV: EnvName[] = ["DATABASE_URL", "REDIS_URL", "APP_SECRET", "APP_URL"];
export const WORKER_ENV: EnvName[] = ["DATABASE_URL", "REDIS_URL", "APP_SECRET", "APP_URL"];

/** Throws an error that names every missing or invalid variable. */
export function requireEnv(names: EnvName[], service: string): void {
  const problems: string[] = [];
  for (const name of names) {
    const value = process.env[name];
    if (!value) problems.push(`${name} is missing`);
    else if (name === "APP_SECRET" && Buffer.byteLength(value) < 32) problems.push("APP_SECRET must be at least 32 bytes");
    else if (name === "APP_URL" && !URL.canParse(value)) problems.push("APP_URL is not a valid URL");
  }
  if (problems.length) throw new Error(`[${service}] invalid environment: ${problems.join(", ")}`);
}

function required(name: EnvName): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export const env = {
  redisUrl: () => required("REDIS_URL"),
  appSecret: () => required("APP_SECRET"),
  /** Public origin without a trailing slash. */
  appUrl: () => required("APP_URL").replace(/\/+$/, ""),
  appOrigin: () => new URL(required("APP_URL")).origin,
  /** Optional. Google sign-in is offered only when both values are set. */
  google: () => {
    const id = process.env.GOOGLE_CLIENT_ID?.trim();
    const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    return id && secret ? { id, secret } : null;
  },
  /** Optional. Public contact address shown on /privacy. */
  privacyContact: () => process.env.PRIVACY_CONTACT_EMAIL?.trim() || null,
  /** Optional. A WhatsApp number or an email address; purchases are closed without it. */
  billingContact: (): { kind: "whatsapp" | "email"; value: string } | null => {
    const raw = process.env.BILLING_CONTACT?.trim() ?? "";
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return { kind: "email", value: raw };
    // 0812… is the local form of 62812…, which wa.me requires.
    const digits = raw.replace(/\D/g, "").replace(/^0/, "62");
    return digits.length >= 9 && digits.length <= 15 ? { kind: "whatsapp", value: digits } : null;
  },
  /** Optional. The help chat exists only when both values are valid; the secret is used in both directions. */
  support: () => {
    const url = process.env.SUPPORT_WEBHOOK_URL?.trim() ?? "";
    const secret = process.env.SUPPORT_SECRET?.trim() ?? "";
    return /^https?:\/\//.test(url) && URL.canParse(url) && secret.length >= 32 ? { url, secret } : null;
  },
  maxUploadSize: () => positiveInt(process.env.MAX_UPLOAD_SIZE, DEFAULT_MAX_UPLOAD_SIZE),
  workerConcurrency: () => positiveInt(process.env.WORKER_CONCURRENCY, 2),
  /** `/data` in every deployment; overridable for local development only. */
  dataDir: () => process.env.DATA_DIR || "/data",
};

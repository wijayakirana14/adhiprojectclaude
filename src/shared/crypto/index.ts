// PRD §12: AES-256-GCM credential encryption, token hashing, OTP HMAC.
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../config/env";

export class DecryptError extends Error {
  constructor() {
    super("A stored credential could not be decrypted. Check that APP_SECRET is unchanged, then save the API key again.");
    this.name = "DecryptError";
  }
}

// The HKDF salt keeps its original value: changing it would make every stored API key undecryptable.
function deriveKey(info: string): Buffer {
  return Buffer.from(hkdfSync("sha256", env.appSecret(), "ai-notetaker", info, 32));
}

/** Stored format: v1:{iv}:{authTag}:{ciphertext}, each base64. */
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey("credentials:v1"), iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}

export function decryptSecret(stored: string): string {
  const [version, iv, tag, data] = stored.split(":");
  if (version !== "v1" || !iv || !tag || data === undefined) throw new DecryptError();
  try {
    const decipher = createDecipheriv("aes-256-gcm", deriveKey("credentials:v1"), Buffer.from(iv, "base64"), { authTagLength: 16 });
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    throw new DecryptError();
  }
}

/** First 3 characters, "...", last 4. Very short values are fully hidden. */
export function maskKey(key: string): string {
  return key.length <= 8 ? "***" : `${key.slice(0, 3)}...${key.slice(-4)}`;
}

export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

export const randomToken = (): string => randomBytes(32).toString("base64url");

export const generateOtp = (): string => String(randomInt(0, 1_000_000)).padStart(6, "0");

export const hashOtp = (code: string): string => createHmac("sha256", deriveKey("otp:v1")).update(code).digest("hex");

export function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

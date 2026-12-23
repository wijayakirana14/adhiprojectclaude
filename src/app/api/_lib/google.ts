// "Continue with Google": OAuth 2.0 authorization code flow with PKCE, state and nonce (PRD §12).
import { createHash } from "node:crypto";
import { z } from "zod";
import { env } from "@/shared/config/env";
import { randomToken } from "@/shared/crypto";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TIMEOUT_MS = 10_000;

export const GOOGLE_COOKIE = "an_google";
export const googleCookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth/google", maxAge: 600 } as const;

/** Codes shown by `/login?error=`. */
export type GoogleErrorCode = "google_cancelled" | "google_unverified" | "google_failed";

export class GoogleError extends Error {
  constructor(readonly code: GoogleErrorCode, message: string) {
    super(message);
    this.name = "GoogleError";
  }
}

export interface GoogleAttempt {
  state: string;
  nonce: string;
  verifier: string;
}

export const newAttempt = (): GoogleAttempt => ({ state: randomToken(), nonce: randomToken(), verifier: randomToken() });

// The three values are base64url, so "." is a safe separator.
export const packAttempt = (a: GoogleAttempt) => [a.state, a.nonce, a.verifier].join(".");

export function unpackAttempt(value: string | undefined): GoogleAttempt | null {
  const [state, nonce, verifier, ...rest] = (value ?? "").split(".");
  return state && nonce && verifier && !rest.length ? { state, nonce, verifier } : null;
}

const redirectUri = () => `${env.appUrl()}/api/auth/google/callback`;

export function authorizationUrl(clientId: string, attempt: GoogleAttempt): string {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email",
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash("sha256").update(attempt.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  email_verified: z.boolean().optional(),
  hd: z.string().optional(),
});

/**
 * Returns the signed-in address. The signature is not checked because the token comes straight from
 * Google over TLS (OpenID Connect Core §3.1.3.7); never call this with a token sent by a browser.
 */
export function emailFromIdToken(idToken: string, clientId: string, nonce: string, now = Date.now()): string {
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    throw new GoogleError("google_failed", "unreadable id_token");
  }
  const parsed = claimsSchema.safeParse(raw);
  if (!parsed.success) throw new GoogleError("google_failed", "incomplete id_token");
  const c = parsed.data;
  if (!ISSUERS.includes(c.iss) || c.aud !== clientId || c.nonce !== nonce || c.exp * 1000 <= now) {
    throw new GoogleError("google_failed", "id_token rejected");
  }
  // Google vouches for current ownership only of Gmail and Workspace addresses. Other addresses may have
  // changed hands since Google verified them, so those people use the email code instead.
  if (!c.email_verified || !(c.email.endsWith("@gmail.com") || c.hd)) {
    throw new GoogleError("google_unverified", "Google is not authoritative for this address");
  }
  return c.email;
}

export async function exchangeCode(client: { id: string; secret: string }, code: string, attempt: GoogleAttempt): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      client_id: client.id,
      client_secret: client.secret,
      code,
      code_verifier: attempt.verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new GoogleError("google_failed", `token endpoint returned ${response.status}`);
  const body = (await response.json()) as { id_token?: unknown };
  if (typeof body.id_token !== "string") throw new GoogleError("google_failed", "no id_token");
  return emailFromIdToken(body.id_token, client.id, attempt.nonce);
}

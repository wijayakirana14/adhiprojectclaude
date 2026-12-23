export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, GOOGLE_COOKIE, googleCookieOptions, GoogleError, unpackAttempt } from "../../../_lib/google";
import { route } from "../../../_lib/http";
import { upsertUser } from "../../../_lib/login";
import { startUserSession } from "../../../_lib/session";
import { env } from "@/shared/config/env";
import { redact } from "@/shared/config/redact";

async function signedInEmail(req: NextRequest): Promise<string> {
  const client = env.google();
  const attempt = unpackAttempt(req.cookies.get(GOOGLE_COOKIE)?.value);
  const params = req.nextUrl.searchParams;
  if (!client || !attempt || params.get("state") !== attempt.state) throw new GoogleError("google_failed", "state mismatch");
  if (params.get("error") === "access_denied") throw new GoogleError("google_cancelled", "cancelled by the user");
  const code = params.get("code");
  if (!code) throw new GoogleError("google_failed", "no code");
  return exchangeCode(client, code, attempt);
}

/** The browser navigates here, so every outcome is a redirect to a page rather than JSON. */
export const GET = route(async (req) => {
  let res: NextResponse;
  try {
    const user = await upsertUser(await signedInEmail(req));
    res = NextResponse.redirect(`${env.appUrl()}/dashboard`);
    await startUserSession(res, user.id);
  } catch (e) {
    const code = e instanceof GoogleError ? e.code : "google_failed";
    if (code === "google_failed") console.error("[api] google sign-in:", e instanceof Error ? redact(e.message) : "unknown error");
    res = NextResponse.redirect(`${env.appUrl()}/login?error=${code}`);
  }
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(GOOGLE_COOKIE, "", { ...googleCookieOptions, maxAge: 0 });
  return res;
});

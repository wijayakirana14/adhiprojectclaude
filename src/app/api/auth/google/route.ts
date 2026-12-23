export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { authorizationUrl, GOOGLE_COOKIE, googleCookieOptions, newAttempt, packAttempt } from "../../_lib/google";
import { route } from "../../_lib/http";
import { env } from "@/shared/config/env";

export const GET = route(async () => {
  const client = env.google();
  if (!client) return NextResponse.redirect(`${env.appUrl()}/login?error=google_failed`);
  const attempt = newAttempt();
  const res = NextResponse.redirect(authorizationUrl(client.id, attempt));
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(GOOGLE_COOKIE, packAttempt(attempt), googleCookieOptions);
  return res;
});

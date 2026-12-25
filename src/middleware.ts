// "/id" and the articles below it are always Indonesian, whatever the cookie says, so search engines can index it (they send no cookie).
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER } from "@/lib/i18n/config";

// Only these pages: large uploads must never pass through middleware (PRD §13).
export const config = { matcher: "/id/:path*" };

export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, "id");
  return NextResponse.next({ request: { headers } });
}

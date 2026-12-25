// "/id" is always Indonesian, whatever the cookie says, so search engines can index it (they send no cookie).
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER } from "@/lib/i18n/config";

// Only this page: large uploads must never pass through middleware (PRD §13).
export const config = { matcher: "/id" };

export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, "id");
  return NextResponse.next({ request: { headers } });
}

// Shared Route Handler plumbing (PRD §9 conventions).
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/shared/config/env";
import { redact } from "@/shared/config/redact";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export const notFound = (message = "Not found.") => new HttpError(404, "NOT_FOUND", message);

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const noContent = () => new NextResponse(null, { status: 204 });

export function errorResponse(e: unknown, scope: string): NextResponse {
  if (e instanceof HttpError) return json({ error: { code: e.code, message: e.message, ...e.extra } }, e.status);
  console.error(`[api] ${scope}:`, e instanceof Error ? `${e.name}: ${redact(e.message)}` : "unknown error");
  return json({ error: { code: "INTERNAL", message: "Something went wrong. Please try again." } }, 500);
}

/**
 * Wraps a handler with the Origin check for state-changing requests and uniform errors.
 * Authorization is NOT done here: every handler verifies its own session (PRD §12).
 */
export function route<P = unknown>(fn: (req: NextRequest, params: P) => Promise<NextResponse>) {
  return async (req: NextRequest, context: { params: Promise<P> }): Promise<NextResponse> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD" && req.headers.get("origin") !== env.appOrigin()) {
        throw new HttpError(403, "BAD_ORIGIN", "This request was blocked because it came from an unexpected origin.");
      }
      return await fn(req, await context.params);
    } catch (e) {
      return errorResponse(e, `${req.method} ${req.nextUrl.pathname}`);
    }
  };
}

const MAX_JSON_BYTES = 64 * 1024;

export async function readJson<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  const invalid = (message: string) => new HttpError(400, "VALIDATION_ERROR", message);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_JSON_BYTES) throw invalid("Request body is too large.");
  const text = await req.text();
  if (text.length > MAX_JSON_BYTES) throw invalid("Request body is too large.");
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw invalid("Request body must be JSON.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw invalid(issue ? `${issue.path.join(".") || "body"}: ${issue.message}` : "Invalid request.");
  }
  return parsed.data;
}

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

export function pageParams(req: NextRequest) {
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? 25);
  const cursor = req.nextUrl.searchParams.get("cursor") || null;
  return {
    limit: Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 25,
    cursor,
  };
}

/** Prisma arguments for newest-first cursor pagination. */
export function pageArgs({ limit, cursor }: { limit: number; cursor: string | null }) {
  return {
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  };
}

export function toPage<T extends { id: string }, U>(rows: T[], limit: number, map: (row: T) => U) {
  const items = rows.slice(0, limit);
  return { items: items.map(map), nextCursor: rows.length > limit ? items[items.length - 1]!.id : null };
}

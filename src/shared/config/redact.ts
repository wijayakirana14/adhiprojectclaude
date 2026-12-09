/** Strips anything that looks like an API key before a message is stored, logged or returned. */
export function redact(message: string, secrets: string[] = []): string {
  let out = message;
  for (const s of secrets) if (s) out = out.split(s).join("[redacted]");
  return out
    .replace(/\b(sk|re|rk|pk|gsk)[-_][A-Za-z0-9_*\-.]{4,}/g, "[redacted]")
    .replace(/Bearer\s+[^\s"']+/gi, "Bearer [redacted]")
    .slice(0, 500);
}

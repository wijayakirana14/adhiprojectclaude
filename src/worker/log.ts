import { redact } from "../shared/config/redact";

/** Never pass note content or credentials here (PRD §12). */
export function log(scope: string, message: string, error?: unknown): void {
  const detail = error instanceof Error ? ` | ${error.name}: ${redact(error.message)}` : "";
  const line = `${new Date().toISOString()} [${scope}] ${message}${detail}`;
  if (error) console.error(line);
  else console.log(line);
}

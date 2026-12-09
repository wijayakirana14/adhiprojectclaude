// PRD §10: exit with a named error when a required variable is missing.
import { requireEnv, WEB_ENV } from "./shared/config/env";

// Mock mode is a UI-only demo and needs no backend.
if (process.env.NEXT_PUBLIC_MOCK_API !== "1") {
  try {
    requireEnv(WEB_ENV, "web");
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}

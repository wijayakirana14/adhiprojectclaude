// Measures an uploaded file so its length can be checked against the quota.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Whole seconds, or null when the file can't be read; the worker then reports it as invalid. */
export async function audioSeconds(file: string): Promise<number | null> {
  try {
    const { stdout } = await run(
      "ffprobe",
      ["-v", "error", "-protocol_whitelist", "file,pipe", "-show_entries", "format=duration", "-of", "json", file],
      { timeout: 30_000 },
    );
    const seconds = Number((JSON.parse(stdout) as { format?: { duration?: string } }).format?.duration);
    return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : null;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") console.error("[upload] ffprobe is not installed");
    return null;
  }
}

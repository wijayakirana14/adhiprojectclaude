// ffprobe / ffmpeg. Always an argument array, never a shell (PRD §12).
import { spawn } from "node:child_process";
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { PipelineError } from "../shared/ai/errors";

export const CHUNK_SECONDS = 600;
export const MAX_AUDIO_SECONDS = 4 * 3600;
const BITRATE_BYTES_PER_SEC = 4000; // 32 kbps

function run(command: string, args: string[], signal: AbortSignal, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { signal, timeout: timeoutMs, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr = (stderr + d).slice(-4000)));
    child.on("error", reject); // missing binary or aborted
    child.on("close", (code, killedBy) => {
      if (code === 0) return resolve(stdout);
      // Disk trouble or an external kill is worth retrying; anything else means a bad file.
      if (killedBy || /No space left|Input\/output error|Permission denied|Cannot allocate memory/i.test(stderr)) {
        return reject(new Error(`${command} was interrupted`));
      }
      reject(new PipelineError("AUDIO_INVALID"));
    });
  });
}

/** Duration in seconds; rejects corrupt, silent-container and over-long files. */
export async function probeDuration(file: string, signal: AbortSignal): Promise<number> {
  await stat(file); // a missing file is an infrastructure problem, not a corrupt one
  const out = await run(
    "ffprobe",
    ["-v", "error", "-protocol_whitelist", "file,pipe", "-show_entries", "format=duration:stream=codec_type", "-of", "json", file],
    signal,
    120_000,
  );
  const info = JSON.parse(out) as { format?: { duration?: string }; streams?: Array<{ codec_type?: string }> };
  const duration = Number(info.format?.duration);
  if (!info.streams?.some((s) => s.codec_type === "audio") || !Number.isFinite(duration) || duration <= 0) {
    throw new PipelineError("AUDIO_INVALID");
  }
  if (duration > MAX_AUDIO_SECONDS) throw new PipelineError("AUDIO_TOO_LONG");
  return duration;
}

/** Mono 16 kHz 32 kbps MP3 in 10-minute chunks; returns the chunk paths in order. */
export async function splitAudio(file: string, dir: string, signal: AbortSignal): Promise<string[]> {
  await mkdir(dir, { recursive: true });
  await run(
    "ffmpeg",
    [
      "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe", "-i", file,
      "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-b:a", "32k",
      "-f", "segment", "-segment_time", String(CHUNK_SECONDS), "-reset_timestamps", "1",
      path.join(dir, "chunk-%03d.mp3"),
    ],
    signal,
    30 * 60_000,
  );
  const chunks = (await readdir(dir)).filter((f) => f.startsWith("chunk-")).sort().map((f) => path.join(dir, f));
  // Providers reject near-empty files, which the segmenter can leave at the very end.
  const last = chunks.at(-1);
  if (chunks.length > 1 && last && (await stat(last)).size < BITRATE_BYTES_PER_SEC / 2) chunks.pop();
  if (!chunks.length) throw new PipelineError("AUDIO_INVALID");
  return chunks;
}

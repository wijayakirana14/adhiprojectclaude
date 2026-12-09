// Volume paths (PRD §11). Built from server-generated ids only (PRD §12).
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env";

function safeId(id: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid storage id");
  return id;
}

export const uploadDir = (jobId: string) => path.join(env.dataDir(), "uploads", safeId(jobId));
export const workDir = (jobId: string) => path.join(env.dataDir(), "work", safeId(jobId));
export const outputDir = (jobId: string) => path.join(env.dataDir(), "outputs", safeId(jobId));

export async function writeFileAtomic(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tmp, content, "utf8");
  await rename(tmp, file);
}

export const removeDir = (dir: string) => rm(dir, { recursive: true, force: true });

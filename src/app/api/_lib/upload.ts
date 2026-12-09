// Streams one multipart file to disk without buffering it (PRD §11, §13).
import { createWriteStream } from "node:fs";
import { mkdir, open } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import busboy from "busboy";
import type { NextRequest } from "next/server";
import { ACCEPTED_EXTENSIONS } from "@/shared/contracts/api";
import { HttpError } from "./http";

const MIME_BY_EXTENSION: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".mpeg": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
};

const MULTIPART_OVERHEAD = 1024 * 1024;

export const unsupported = () =>
  new HttpError(415, "UNSUPPORTED_FORMAT", "Unsupported file. Upload an MP3, M4A, WAV or MPEG audio file.");

const tooLarge = (max: number) =>
  new HttpError(413, "FILE_TOO_LARGE", `The file is larger than the ${Math.round(max / 1024 / 1024)} MB limit.`);

/** Reads and discards the body so the browser receives our error instead of a broken connection. */
export async function drainBody(req: NextRequest, limit: number): Promise<void> {
  const reader = req.body?.getReader();
  if (!reader) return;
  let total = 0;
  try {
    while (total <= limit) {
      const { done, value } = await reader.read();
      if (done) return;
      total += value.byteLength;
    }
    await reader.cancel();
  } catch {
    // the client went away
  }
}

export function matchesMagicBytes(head: Buffer, extension: string): boolean {
  if (extension === ".wav") return head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WAVE";
  if (extension === ".m4a") return head.toString("latin1", 4, 8) === "ftyp";
  // MP3 / MPEG audio: an ID3 tag or an MPEG audio frame header.
  if (head.toString("latin1", 0, 3) === "ID3") return true;
  const [b0, b1, b2] = head;
  return head.length >= 3 && b0 === 0xff && (b1! & 0xe0) === 0xe0 && (b1! & 0x06) !== 0 && (b2! & 0xf0) !== 0xf0 && (b2! & 0x0c) !== 0x0c;
}

export interface StoredUpload {
  originalFilename: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
}

/** Writes the `file` field to `dir/original.{ext}`. The caller removes `dir` if this throws. */
export async function receiveUpload(req: NextRequest, dir: string, maxBytes: number): Promise<StoredUpload> {
  const hardLimit = maxBytes * 2 + MULTIPART_OVERHEAD;
  const contentType = req.headers.get("content-type") ?? "";
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes + MULTIPART_OVERHEAD) {
    await drainBody(req, hardLimit);
    throw tooLarge(maxBytes);
  }
  if (!req.body || !contentType.toLowerCase().startsWith("multipart/form-data")) throw unsupported();

  let parser: busboy.Busboy;
  try {
    parser = busboy({ headers: { "content-type": contentType }, defParamCharset: "utf8", limits: { files: 1, fields: 5, fileSize: maxBytes + 1 } });
  } catch {
    throw unsupported();
  }

  const source = Readable.fromWeb(req.body as unknown as NodeReadableStream);
  let received = 0;
  const guard = new Transform({
    transform(chunk: Buffer, _enc, done) {
      received += chunk.length;
      done(received > hardLimit ? tooLarge(maxBytes) : null, chunk);
    },
  });

  let upload: StoredUpload | null = null;
  let rejected: HttpError | null = null;
  let writing: Promise<void> = Promise.resolve();
  let writeError: unknown = null;

  parser.on("file", (field, stream, info) => {
    const name = path.basename(info.filename ?? "").replace(/[\u0000-\u001f\u007f]/g, "").slice(-255);
    const extension = path.extname(name).toLowerCase();
    if (field !== "file" || upload) return void stream.resume();
    if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(extension)) {
      rejected = unsupported();
      return void stream.resume();
    }
    const current: StoredUpload = {
      originalFilename: name,
      filePath: path.join(dir, `original${extension}`),
      mimeType: MIME_BY_EXTENSION[extension]!,
      sizeBytes: 0,
    };
    upload = current;
    // Counting happens inside the pipeline: a "data" listener would start the flow early and lose bytes.
    const counter = new Transform({
      transform(chunk: Buffer, _enc, done) {
        current.sizeBytes += chunk.length;
        done(null, chunk);
      },
    });
    writing = pipeline(stream, counter, createWriteStream(current.filePath))
      .catch((e) => {
        writeError = e;
        source.destroy(e as Error); // stop reading, otherwise the parser would wait forever
      });
  });

  await mkdir(dir, { recursive: true });
  try {
    await pipeline(source, guard, parser);
  } catch (e) {
    await writing;
    if (e instanceof HttpError) throw e;
    if (writeError) throw writeError;
    throw new HttpError(400, "UPLOAD_INTERRUPTED", "The upload was interrupted. Please try again.");
  }
  await writing;
  if (writeError) throw writeError;
  if (rejected) throw rejected;

  const stored = upload as StoredUpload | null;
  if (!stored) throw unsupported();
  if (stored.sizeBytes > maxBytes) throw tooLarge(maxBytes);

  const handle = await open(stored.filePath, "r");
  try {
    const head = Buffer.alloc(12);
    const { bytesRead } = await handle.read(head, 0, 12, 0);
    if (!matchesMagicBytes(head.subarray(0, bytesRead), path.extname(stored.filePath))) throw unsupported();
  } finally {
    await handle.close();
  }
  return stored;
}

// OpenAI-compatible requests. Imported by the worker only (PRD §7).
import OpenAI, { toFile } from "openai";
import { PipelineError } from "./errors";

export const TRANSCRIPTION_TIMEOUT_MS = 300_000;
export const TEXT_TIMEOUT_MS = 120_000;

export interface Provider {
  role: "PRIMARY" | "FALLBACK";
  baseUrl: string;
  apiKey: string;
  transcriptionModel: string;
  textModel: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Completion {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface Segment {
  start: number;
  text: string;
}

export interface Transcription {
  text: string;
  /** Null when the provider or model returns no timing. */
  segments: Segment[] | null;
}

function client(baseUrl: string, apiKey: string, timeout: number): OpenAI {
  // Built-in retries are disabled so retry counts stay accurate (PRD §11).
  return new OpenAI({ baseURL: baseUrl, apiKey, timeout, maxRetries: 0, organization: null, project: null, logLevel: "off" });
}

/** Bounds the whole exchange, including reading the response body. */
const bounded = (ms: number, signal?: AbortSignal) =>
  signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);

export async function chatCompletion(provider: Provider, messages: ChatMessage[], signal?: AbortSignal): Promise<Completion> {
  const response = await client(provider.baseUrl, provider.apiKey, TEXT_TIMEOUT_MS).chat.completions.create(
    { model: provider.textModel, messages },
    { signal: bounded(TEXT_TIMEOUT_MS, signal) },
  );
  const text = response?.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new PipelineError("INVALID_MODEL_OUTPUT");
  return {
    text,
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
  };
}

export async function transcribe(provider: Provider, audio: Buffer, filename: string, signal?: AbortSignal): Promise<Transcription> {
  const type = filename.endsWith(".wav") ? "audio/wav" : "audio/mpeg";
  const request = async (timed: boolean): Promise<unknown> =>
    client(provider.baseUrl, provider.apiKey, TRANSCRIPTION_TIMEOUT_MS).audio.transcriptions.create(
      { model: provider.transcriptionModel, file: await toFile(audio, filename, { type }), ...(timed && { response_format: "verbose_json" as const }) },
      { signal: bounded(TRANSCRIPTION_TIMEOUT_MS, signal) },
    );
  // Only Whisper models return timing; others reject the format.
  const response = /whisper/i.test(provider.transcriptionModel)
    ? await request(true).catch((e: { status?: number }) => {
        if (e?.status === 400) return request(false);
        throw e;
      })
    : await request(false);
  const { text, segments } = (response ?? {}) as { text?: unknown; segments?: unknown };
  if (typeof text !== "string") throw new PipelineError("INVALID_MODEL_OUTPUT");
  const timed = Array.isArray(segments)
    ? segments.filter((s): s is Segment => typeof s?.text === "string" && Number.isFinite(s.start)).map((s) => ({ start: s.start, text: s.text }))
    : [];
  return { text, segments: timed.length ? timed : null };
}

export async function listModels(baseUrl: string, apiKey: string, signal?: AbortSignal): Promise<string[]> {
  const page = await client(baseUrl, apiKey, 60_000).models.list({ signal });
  const data = Array.isArray(page.data) ? page.data : [];
  return data.map((m) => m.id).filter((id): id is string => typeof id === "string").sort();
}

/** The bundled 1-second sample used by "Test connection": 16 kHz mono PCM, a quiet tone. */
export function sampleWav(): Buffer {
  const rate = 16_000;
  const buffer = Buffer.alloc(44 + rate * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + rate * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(rate * 2, 40);
  for (let i = 0; i < rate; i++) buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 3000), 44 + i * 2);
  return buffer;
}

// Error classification (PRD §11). The only place that decides retry and fallback behaviour.
import { APIConnectionError, APIError } from "openai";

export type PipelineErrorCode =
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "PROVIDER_REJECTED"
  | "AUDIO_INVALID"
  | "AUDIO_TOO_LONG"
  | "INVALID_MODEL_OUTPUT"
  | "CONFIG_INVALID"
  | "INFRASTRUCTURE"
  | "STALLED";

const MESSAGES: Record<PipelineErrorCode, string> = {
  PROVIDER_TIMEOUT: "The AI service took too long to respond.",
  PROVIDER_RATE_LIMITED: "The AI service is rate limiting requests.",
  PROVIDER_UNAVAILABLE: "The AI service is temporarily unavailable.",
  PROVIDER_REJECTED: "The AI service rejected the request.",
  AUDIO_INVALID: "The audio file appears to be corrupt or unreadable.",
  AUDIO_TOO_LONG: "The recording is longer than the 4 hour limit.",
  INVALID_MODEL_OUTPUT: "The AI service returned a response we couldn't use.",
  CONFIG_INVALID: "Processing isn't configured correctly. Please contact the administrator.",
  INFRASTRUCTURE: "A server problem interrupted processing.",
  STALLED: "Processing stopped responding too many times.",
};

const TRANSIENT = new Set<PipelineErrorCode>(["PROVIDER_TIMEOUT", "PROVIDER_RATE_LIMITED", "PROVIDER_UNAVAILABLE", "INFRASTRUCTURE"]);
const FALLBACK_ELIGIBLE = new Set<PipelineErrorCode>(["PROVIDER_TIMEOUT", "PROVIDER_RATE_LIMITED", "PROVIDER_UNAVAILABLE"]);

export class PipelineError extends Error {
  readonly code: PipelineErrorCode;
  /** `message` is stored on the job and shown to the user, so it must stay sanitized. */
  constructor(code: PipelineErrorCode, message: string = MESSAGES[code]) {
    super(message);
    this.name = "PipelineError";
    this.code = code;
  }
  get transient() {
    return TRANSIENT.has(this.code);
  }
  get fallbackEligible() {
    return FALLBACK_ELIGIBLE.has(this.code);
  }
}

/** Classifies an error thrown by a provider request. */
export function classifyProviderError(error: unknown): PipelineError {
  if (error instanceof PipelineError) return error;
  if (error instanceof APIConnectionError) return new PipelineError("PROVIDER_TIMEOUT");
  if (error instanceof APIError && typeof error.status === "number") {
    if (error.status === 429) return new PipelineError("PROVIDER_RATE_LIMITED");
    if (error.status >= 500) return new PipelineError("PROVIDER_UNAVAILABLE");
    return new PipelineError("PROVIDER_REJECTED", `${MESSAGES.PROVIDER_REJECTED} (HTTP ${error.status})`);
  }
  const name = error instanceof Error ? error.name : "";
  if (name === "TimeoutError" || name === "AbortError" || name === "APIUserAbortError") return new PipelineError("PROVIDER_TIMEOUT");
  // A truncated or garbled response body.
  return new PipelineError("PROVIDER_UNAVAILABLE");
}

/** Anything else that escapes the pipeline is database, Redis or disk trouble. */
export function toPipelineError(error: unknown): PipelineError {
  return error instanceof PipelineError ? error : new PipelineError("INFRASTRUCTURE");
}

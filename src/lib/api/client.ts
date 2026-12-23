import type { ApiErrorBody, ErrorCode } from "@/shared/contracts/api";

export const MOCK_API = process.env.NEXT_PUBLIC_MOCK_API === "1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly attemptsLeft?: number;
  /** Set on QUOTA_EXCEEDED. */
  readonly neededSec?: number | null;
  readonly availableSec?: number;

  constructor(status: number, code: ErrorCode, message: string, extra: Pick<ApiErrorBody["error"], "attemptsLeft" | "neededSec" | "availableSec"> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.attemptsLeft = extra.attemptsLeft;
    this.neededSec = extra.neededSec;
    this.availableSec = extra.availableSec;
  }
}

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RawResponse {
  status: number;
  body: unknown;
}

function toError(res: RawResponse): ApiError {
  const err = (res.body as ApiErrorBody | null)?.error;
  if (err) return new ApiError(res.status, err.code, err.message, err);
  return new ApiError(res.status, res.status === 404 ? "NOT_FOUND" : "UNKNOWN", "Something went wrong. Please try again.");
}

async function send(method: Method, path: string, body?: unknown): Promise<RawResponse> {
  if (MOCK_API) {
    const { mockRequest } = await import("./mock");
    return mockRequest(method, path, body);
  }
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Can't reach the server. Check your connection and try again.");
  }
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  return { status: res.status, body: parsed };
}

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const res = await send(method, path, body);
  if (res.status >= 200 && res.status < 300) return res.body as T;
  throw toError(res);
}

export interface UploadHandle {
  promise: Promise<{ jobId: string }>;
  abort: () => void;
}

/** Multipart upload with progress (fetch has no upload progress, so XHR is used). */
export function uploadFile(file: File, onProgress: (loaded: number, total: number) => void): UploadHandle {
  if (MOCK_API) {
    let aborted = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const promise = new Promise<{ jobId: string }>((resolve, reject) => {
      let loaded = 0;
      const step = Math.max(file.size / 25, 1);
      timer = setInterval(async () => {
        if (aborted) {
          clearInterval(timer);
          reject(new ApiError(0, "ABORTED", "Upload cancelled."));
          return;
        }
        loaded = Math.min(file.size, loaded + step);
        onProgress(loaded, file.size);
        if (loaded >= file.size) {
          clearInterval(timer);
          const { mockUpload } = await import("./mock");
          const res = mockUpload(file);
          if (res.status === 202) resolve(res.body as { jobId: string });
          else reject(toError(res));
        }
      }, 80);
    });
    return { promise, abort: () => (aborted = true) };
  }

  const xhr = new XMLHttpRequest();
  const promise = new Promise<{ jobId: string }>((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    xhr.open("POST", "/api/jobs");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded, e.total);
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status === 202) resolve(body as { jobId: string });
      else reject(toError({ status: xhr.status, body }));
    };
    xhr.onerror = () => reject(new ApiError(0, "NETWORK", "The upload was interrupted. Check your connection and try again."));
    xhr.onabort = () => reject(new ApiError(0, "ABORTED", "Upload cancelled."));
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}

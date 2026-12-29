// API contract shared by web UI, Route Handlers and worker (PRD §8, §9).
// Keep this file free of runtime imports so every service can use it.

export type JobStatus = "queued" | "processing" | "completed" | "failed";
export type JobStage = "transcription" | "summary" | "action_items" | "mind_map";
export type ProviderRole = "PRIMARY" | "FALLBACK";
export type ProviderUsed = "PRIMARY" | "FALLBACK" | "MIXED";
export type EmailType = "LOGIN" | "RESULT_SUCCESS" | "RESULT_FAILURE" | "TEST";
export type EmailStatus = "PENDING" | "SENT" | "FAILED";

export type ErrorCode =
  | "EMAIL_NOT_CONFIGURED"
  | "EMAIL_SEND_FAILED"
  | "INVALID_CODE"
  | "CODE_EXPIRED"
  | "LINK_EXPIRED"
  | "INVALID_CREDENTIALS"
  | "AI_NOT_CONFIGURED"
  | "QUEUE_UNAVAILABLE"
  | "QUOTA_EXCEEDED"
  | "USER_NOT_FOUND"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FORMAT"
  | "API_KEY_REQUIRED"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "RESEND_COOLDOWN"
  | (string & {});

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; attemptsLeft?: number; neededSec?: number | null; availableSec?: number };
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

// ---------- Public ----------
export interface PublicStatus {
  emailReady: boolean;
  googleReady: boolean;
}

export interface User {
  id: string;
  email: string;
}

export interface Me {
  user: User;
  aiReady: boolean;
  maxUploadSize: number;
}

// ---------- Billing ----------
export type PlanCode = "PACK" | "PERSONAL" | "PRO";
export type GrantStatus = "active" | "upcoming" | "used" | "expired" | "cancelled";

export interface GrantView {
  id: string;
  plan: PlanCode;
  priceIdr: number;
  quotaSec: number;
  usedSec: number;
  startsAt: string;
  expiresAt: string;
  createdAt: string;
  status: GrantStatus;
}

export interface BillingResponse {
  free: { limitSec: number; usedSec: number; resetsAt: string };
  /** Held by recordings that are still queued or processing. */
  reservedSec: number;
  availableSec: number;
  grants: GrantView[];
  /** Null while sales are closed. */
  contact: { kind: "whatsapp" | "email"; value: string } | null;
}

export interface AdminGrantItem extends GrantView {
  userEmail: string;
  note: string | null;
}

export interface GrantInput {
  email: string;
  plan: PlanCode;
  afterCurrent: boolean;
  note?: string;
}

// ---------- Help chat ----------
export type SupportSender = "USER" | "AI" | "TEAM";

export interface SupportMessageView {
  id: string;
  sender: SupportSender;
  body: string;
  createdAt: string;
}

export interface SupportView {
  /** False while the chat is not configured; the button is hidden. */
  enabled: boolean;
  /** Oldest first. */
  messages: SupportMessageView[];
  /** A person is answering; the AI stays quiet. */
  human: boolean;
  unread: number;
}

export const SUPPORT_MAX_LENGTH = 1000;

// ---------- Jobs ----------
export interface JobListItem {
  id: string;
  title: string;
  status: JobStatus;
  createdAt: string;
  audioDurationSec: number | null;
}

export interface Job {
  id: string;
  title: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  audioDurationSec: number | null;
  status: JobStatus;
  stage: JobStage | null;
  progress: number;
  retryCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface JobResultView {
  transcript: string | null;
  summaryMarkdown: string | null;
  mindMapMarkdown: string | null;
  participants: string[];
  /** Start second of each transcript paragraph; empty for older notes. */
  transcriptStarts: number[];
}

export interface ActionItem {
  id: string;
  position: number;
  text: string;
  assignee: string | null;
  dueText: string | null;
  isDone: boolean;
}

export interface JobDetail {
  job: Job;
  result: JobResultView;
  actionItems: ActionItem[];
}

export interface JobStatusView {
  status: JobStatus;
  stage: JobStage | null;
  progress: number;
  queuePosition: number | null;
  retryCount: number;
  errorCode: string | null;
  errorMessage: string | null;
}

// ---------- Admin ----------
export interface Admin {
  id: string;
  email: string;
}

export interface AiProviderConfigView {
  role: ProviderRole;
  baseUrl: string;
  apiKeyMask: string;
  transcriptionModel: string;
  textModel: string;
  /** Null when the provider above also serves the text model. */
  textBaseUrl: string | null;
  textApiKeyMask: string | null;
  pricePerAudioMinuteUsd: string | null;
  pricePer1mInputTokensUsd: string | null;
  pricePer1mOutputTokensUsd: string | null;
  updatedAt: string;
}

export interface AiConfigResponse {
  primary: AiProviderConfigView | null;
  fallback: AiProviderConfigView | null;
}

export interface AiConfigInput {
  baseUrl: string;
  apiKey?: string;
  transcriptionModel: string;
  textModel: string;
  textBaseUrl?: string | null;
  textApiKey?: string;
  pricePerAudioMinuteUsd?: string | null;
  pricePer1mInputTokensUsd?: string | null;
  pricePer1mOutputTokensUsd?: string | null;
}

export interface TaskAccepted {
  taskId: string;
}

export interface CheckResult {
  ok: boolean;
  durationMs: number | null;
  error: string | null;
}

export interface TestConnectionResult {
  text: CheckResult;
  transcription: CheckResult;
}

export type FetchModelsResult = { models: string[] };

export interface TaskState<R> {
  state: "pending" | "done" | "error";
  result?: R;
  error?: string;
}

export interface EmailConfigView {
  apiKeyMask: string;
  senderName: string;
  senderEmail: string;
}

export interface EmailConfigInput {
  apiKey?: string;
  senderName: string;
  senderEmail: string;
}

export interface EmailTestResult {
  status: EmailStatus;
  providerMessageId: string | null;
}

export interface AdminJobItem {
  id: string;
  status: JobStatus;
  stage: JobStage | null;
  userEmail: string;
  audioDurationSec: number | null;
  processingTimeSec: number | null;
  providerUsed: ProviderUsed | null;
  retryCount: number;
  watchdogCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  /** Optional detail (Job.stageProviders), shown when the API includes it. */
  stageProviders?: Record<string, { role: ProviderRole; host: string; model: string }> | null;
}

export interface UsageRow {
  userId: string;
  userEmail: string;
  jobCount: number;
  audioMinutes: number;
  estimatedCostUsd: string;
}

export interface UsageResponse {
  items: UsageRow[];
  totals: { jobCount: number; audioMinutes: number; estimatedCostUsd: string };
}

export interface EmailLogItem {
  id: string;
  type: EmailType;
  toEmail: string;
  status: EmailStatus;
  providerMessageId: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface QueueHealth {
  waiting: number;
  active: number;
  delayed: number;
  failed: number;
}

// ---------- Upload rules (PRD §11) ----------
export const ACCEPTED_EXTENSIONS = [".mp3", ".mpeg", ".m4a", ".wav"] as const;
export const ACCEPTED_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
] as const;
export const DEFAULT_MAX_UPLOAD_SIZE = 104_857_600;

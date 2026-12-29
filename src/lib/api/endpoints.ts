import type {
  ActionItem,
  Admin,
  AdminGrantItem,
  AdminJobItem,
  AiConfigInput,
  AiConfigResponse,
  AiProviderConfigView,
  BillingResponse,
  EmailConfigInput,
  EmailConfigView,
  EmailLogItem,
  EmailStatus,
  EmailTestResult,
  EmailType,
  FetchModelsResult,
  GrantInput,
  JobDetail,
  JobListItem,
  JobStatus,
  JobStatusView,
  Me,
  Page,
  PublicStatus,
  QueueHealth,
  SupportView,
  TaskAccepted,
  TaskState,
  TestConnectionResult,
  UsageResponse,
  User,
} from "@/shared/contracts/api";
import { request } from "./client";

function qs(params: Record<string, string | number | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

type RoleSlug = "primary" | "fallback";

export const api = {
  // Public
  publicStatus: () => request<PublicStatus>("GET", "/api/public/status"),
  requestLogin: (email: string) => request<{ ok: true }>("POST", "/api/auth/request", { email }),
  verifyOtp: (email: string, code: string) => request<{ user: User }>("POST", "/api/auth/verify-otp", { email, code }),
  verifyLink: (token: string) => request<{ user: User }>("POST", "/api/auth/verify-link", { token }),

  // User
  /** Demo mode only; the real flow navigates to /api/auth/google. */
  googleDemo: () => request<{ user: User }>("POST", "/api/auth/google-demo"),
  logout: () => request<void>("POST", "/api/auth/logout"),
  me: () => request<Me>("GET", "/api/me"),
  support: () => request<SupportView>("GET", "/api/support"),
  sendSupport: (message: string) => request<SupportView>("POST", "/api/support", { message }),
  readSupport: () => request<void>("POST", "/api/support/read"),
  billing: () => request<BillingResponse>("GET", "/api/billing"),
  listJobs: (cursor?: string | null, limit = 25) => request<Page<JobListItem>>("GET", `/api/jobs${qs({ cursor, limit })}`),
  getJob: (id: string) => request<JobDetail>("GET", `/api/jobs/${encodeURIComponent(id)}`),
  deleteJob: (id: string) => request<void>("DELETE", `/api/jobs/${encodeURIComponent(id)}`),
  jobStatus: (id: string) => request<JobStatusView>("GET", `/api/jobs/${encodeURIComponent(id)}/status`),
  setActionItem: (jobId: string, itemId: string, isDone: boolean) =>
    request<{ actionItem: ActionItem }>(
      "PATCH",
      `/api/jobs/${encodeURIComponent(jobId)}/action-items/${encodeURIComponent(itemId)}`,
      { isDone },
    ),

  // Admin
  adminLogin: (email: string, password: string) => request<{ admin: Admin }>("POST", "/api/admin/auth/login", { email, password }),
  adminLogout: () => request<void>("POST", "/api/admin/auth/logout"),
  adminMe: () => request<{ admin: Admin }>("GET", "/api/admin/me"),
  getAiConfig: () => request<AiConfigResponse>("GET", "/api/admin/config/ai"),
  saveAiConfig: (role: RoleSlug, input: AiConfigInput) =>
    request<{ config: AiProviderConfigView }>("PUT", `/api/admin/config/ai/${role}`, input),
  deleteFallback: () => request<void>("DELETE", "/api/admin/config/ai/fallback"),
  fetchModels: (role: RoleSlug, body: { baseUrl?: string; apiKey?: string; service?: "main" | "text" }) =>
    request<TaskAccepted>("POST", `/api/admin/config/ai/${role}/models`, body),
  testAi: (role: RoleSlug, body: Partial<Pick<AiConfigInput, "baseUrl" | "apiKey" | "transcriptionModel" | "textModel" | "textBaseUrl" | "textApiKey">>) =>
    request<TaskAccepted>("POST", `/api/admin/config/ai/${role}/test`, body),
  task: <R>(taskId: string) => request<TaskState<R>>("GET", `/api/admin/tasks/${encodeURIComponent(taskId)}`),
  getEmailConfig: () => request<EmailConfigView | null>("GET", "/api/admin/config/email"),
  saveEmailConfig: (input: EmailConfigInput) => request<{ config: EmailConfigView }>("PUT", "/api/admin/config/email", input),
  sendTestEmail: (to: string) => request<EmailTestResult>("POST", "/api/admin/config/email/test", { to }),
  adminJobs: (params: { status?: JobStatus | null; cursor?: string | null; limit?: number }) =>
    request<Page<AdminJobItem>>("GET", `/api/admin/jobs${qs(params)}`),
  usage: (from: string, to: string) => request<UsageResponse>("GET", `/api/admin/usage${qs({ from, to })}`),
  emailLogs: (params: { type?: EmailType | null; status?: EmailStatus | null; cursor?: string | null; limit?: number }) =>
    request<Page<EmailLogItem>>("GET", `/api/admin/email-logs${qs(params)}`),
  adminPlans: (cursor?: string | null, limit = 25) => request<Page<AdminGrantItem>>("GET", `/api/admin/plans${qs({ cursor, limit })}`),
  grantPlan: (input: GrantInput) => request<{ grant: AdminGrantItem }>("POST", "/api/admin/plans", input),
  cancelPlan: (id: string) => request<void>("DELETE", `/api/admin/plans/${encodeURIComponent(id)}`),
  queueHealth: () => request<QueueHealth>("GET", "/api/admin/queue-health"),
};

export type { FetchModelsResult, TestConnectionResult };

/** Poll an admin task until it settles (PRD §11: tasks time out after 60 s). */
export async function waitForTask<R>(taskId: string, signal?: AbortSignal, timeoutMs = 65_000): Promise<R> {
  const started = Date.now();
  for (;;) {
    if (signal?.aborted) throw new Error("aborted");
    const t = await api.task<R>(taskId);
    if (t.state === "done") return t.result as R;
    if (t.state === "error") throw new Error(t.error ?? "The task failed.");
    if (Date.now() - started > timeoutMs) throw new Error("The worker didn't answer within 60 seconds. Is it running?");
    await new Promise((r) => setTimeout(r, 1000));
  }
}

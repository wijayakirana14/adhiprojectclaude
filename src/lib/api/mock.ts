/* In-browser mock of the PRD §9 API, used only when NEXT_PUBLIC_MOCK_API=1.
 * State lives in localStorage so reloads behave like a real backend.
 * Demo credentials: OTP 123456 · admin@example.com + any 12+ char password. */
import type {
  ActionItem,
  AdminGrantItem,
  AdminJobItem,
  AiConfigInput,
  AiProviderConfigView,
  BillingResponse,
  EmailConfigInput,
  EmailConfigView,
  EmailLogItem,
  EmailType,
  GrantInput,
  JobStage,
  JobStatus,
  ProviderRole,
  SupportView,
} from "@/shared/contracts/api";
import { ACCEPTED_EXTENSIONS, DEFAULT_MAX_UPLOAD_SIZE } from "@/shared/contracts/api";
import { FREE_QUOTA_SEC, freeMonthEnd, grantStatus, planExpiry, PLANS } from "@/shared/billing/plans";
import type { Method, RawResponse } from "./client";

const KEY = "an_mock_v1";
const MIN = 60_000;

interface MockJob {
  id: string;
  userEmail: string;
  originalFilename: string;
  title: string | null;
  mimeType: string;
  fileSizeBytes: number;
  audioDurationSec: number;
  createdAt: number;
  scenario: "ok" | "fail" | "retry" | "empty";
  providerUsed: "PRIMARY" | "FALLBACK" | "MIXED";
  done: Record<string, boolean>;
}

interface MockTask {
  kind: "models" | "test";
  createdAt: number;
  transcriptionModel?: string;
}

interface MockState {
  userEmail: string | null;
  adminEmail: string | null;
  pending: { email: string; attempts: number; sentAt: number; consumed: boolean } | null;
  email: (EmailConfigView & { updatedAt: string }) | null;
  ai: { primary: AiProviderConfigView | null; fallback: AiProviderConfigView | null };
  jobs: MockJob[];
  emails: EmailLogItem[];
  tasks: Record<string, MockTask>;
  grants?: MockGrant[];
  support?: SupportView;
}

type MockGrant = Omit<AdminGrantItem, "status" | "usedSec"> & { cancelled: boolean };

// ---------- sample content ----------
const TRANSCRIPT = [
  "Okay, let's get started. The goal today is to lock the Q3 roadmap so engineering can plan the next two sprints. I want to cover offline mode first, then billing, then whatever's left on analytics.",
  "On offline mode, the sync engine is in good shape, but conflict handling still needs work. I'd rather ship it as a beta to a small group than hold it back until everything is perfect. Support would need to know the scope before we announce anything.",
  "That makes sense. If we go beta, we should have a clear way for people to opt out, and a note in the app explaining what's limited. Sekar, can you draft the migration plan for existing local data? Ideally by Friday.",
  "Sure, Friday works. I'll need the final schema from the sync team by Wednesday, though.",
  "For billing, nothing ships this quarter, but we want the usage data in place so the next phase isn't starting from zero. Bima, you were going to look at what we're already recording.",
  "Right. Most of it is there. The gap is per-account totals by month, which finance has asked for twice now. I can have a proposal before the next sync.",
  "Then analytics. Honestly, I think we push the revamp to next quarter. We don't have the people for it alongside offline mode, and half-doing it would be worse than waiting. <script>alert('this must render as text')</script>",
].join("\n\n");

const SUMMARY = `## Overview
The team set the Q3 roadmap: offline mode ships as a limited beta, billing work is limited to preparing usage data, and the analytics revamp moves to next quarter.

## Key points
- The sync engine is stable; conflict handling is the remaining risk.
- A beta needs an opt-out and an in-app note explaining its limits.
- Finance has asked for monthly per-account usage totals.
- There isn't capacity for both offline mode and the analytics revamp.

## Decisions
- Offline mode launches as a beta to a small group first.
- No billing features ship this quarter.
- The analytics revamp moves to next quarter.`;

const MINDMAP = (title: string) => `# ${title}
## Offline mode
- Sync engine stable
- Conflict handling is the risk
- Ship as limited beta
  - Opt-out for users
  - In-app note on limits
## Billing
- No features this quarter
- Monthly usage totals for finance
## Analytics
- Revamp moves to next quarter
- Not enough capacity
## Next steps
- Migration plan by Friday
- Schema by Wednesday
- Beta scope to support`;

const ITEMS: Array<[string, string | null, string | null]> = [
  ["Share the offline beta scope with support before any announcement", null, null],
  ["Draft the migration plan for existing local data", "Sekar", "Friday"],
  ["Send the final sync schema to Sekar", "Sync team", "Wednesday"],
  ["Propose monthly per-account usage totals for finance", "Bima", "before the next sync"],
  ["Add an in-app note explaining beta limits and opt-out", null, null],
];

// ---------- persistence ----------
function seed(): MockState {
  const now = Date.now();
  const job = (p: Partial<MockJob> & Pick<MockJob, "id" | "originalFilename" | "createdAt">): MockJob => ({
    userEmail: "dana@company.com",
    title: null,
    mimeType: "audio/mp4",
    fileSizeBytes: 38_400_000,
    audioDurationSec: 1520,
    scenario: "ok",
    providerUsed: "PRIMARY",
    done: {},
    ...p,
  });
  return {
    userEmail: null,
    adminEmail: null,
    pending: null,
    email: { apiKeyMask: "re_...9c1d", senderName: "RecordCraft", senderEmail: "notes@example.com", updatedAt: new Date(now).toISOString() },
    ai: {
      primary: {
        role: "PRIMARY",
        baseUrl: "https://api.openai.com/v1",
        apiKeyMask: "sk-...4f2a",
        transcriptionModel: "whisper-1",
        textModel: "gpt-4o-mini",
        textBaseUrl: null,
        textApiKeyMask: null,
        pricePerAudioMinuteUsd: "0.006",
        pricePer1mInputTokensUsd: "0.15",
        pricePer1mOutputTokensUsd: "0.60",
        updatedAt: new Date(now).toISOString(),
      },
      fallback: null,
    },
    jobs: [
      job({ id: "cm4demo01", originalFilename: "q3-roadmap.m4a", title: "Q3 roadmap sync", createdAt: now - 26 * 60 * MIN, audioDurationSec: 2531, done: { "cm4demo01-0": true } }),
      job({ id: "cm4demo02", originalFilename: "northwind-call.mp3", title: "Customer call: Northwind", createdAt: now - 5 * 24 * 60 * MIN, audioDurationSec: 1650, providerUsed: "MIXED" }),
      job({ id: "cm4demo03", originalFilename: "board-prep.wav", createdAt: now - 6 * 24 * 60 * MIN, audioDurationSec: 58, scenario: "fail" }),
      job({ id: "cm4demo04", originalFilename: "design-review.m4a", title: "Design review", createdAt: now - 10 * 24 * 60 * MIN, audioDurationSec: 3302, scenario: "empty" }),
      job({ id: "cm4demo05", userEmail: "bima@company.com", originalFilename: "sprint-planning.mp3", title: "Sprint planning", createdAt: now - 2 * 60 * MIN, audioDurationSec: 2531 }),
      job({ id: "cm4demo06", userEmail: "sam@company.com", originalFilename: "all-hands.m4a", title: "All hands", createdAt: now - 20 * 60 * MIN, audioDurationSec: 3302, providerUsed: "FALLBACK" }),
    ],
    emails: [
      { id: "e1", type: "LOGIN", toEmail: "dana@company.com", status: "SENT", providerMessageId: "re_msg_a19e5f30", errorMessage: null, createdAt: new Date(now - 26 * 60 * MIN).toISOString() },
      { id: "e2", type: "RESULT_FAILURE", toEmail: "dana@company.com", status: "FAILED", providerMessageId: null, errorMessage: "422 — sender domain not verified", createdAt: new Date(now - 6 * 24 * 60 * MIN).toISOString() },
      { id: "e3", type: "TEST", toEmail: "ops@example.com", status: "SENT", providerMessageId: "re_msg_02c4e8d1", errorMessage: null, createdAt: new Date(now - 7 * 24 * 60 * MIN).toISOString() },
    ],
    tasks: {},
  };
}

function load(): MockState {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as MockState;
    } catch {
      /* fall through */
    }
  }
  const s = seed();
  save(s);
  return s;
}

function save(s: MockState) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(s));
}

const id = () => "cm" + Math.random().toString(36).slice(2, 12);
const ok = (body: unknown = null, status = 200): RawResponse => ({ status, body });
const fail = (status: number, code: string, message: string, extra: Record<string, unknown> = {}): RawResponse => ({
  status,
  body: { error: { code, message, ...extra } },
});

// ---------- derived job state ----------
interface Derived {
  status: JobStatus;
  stage: JobStage | null;
  progress: number;
  retryCount: number;
  queuePosition: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  finishedAt: number | null;
}

const QUEUE_S = 6;
const RUN_S = 36;

function derive(j: MockJob, now = Date.now()): Derived {
  const t = (now - j.createdAt) / 1000;
  const base: Derived = { status: "queued", stage: null, progress: 0, retryCount: 0, queuePosition: 1, errorCode: null, errorMessage: null, finishedAt: null };
  if (t < QUEUE_S) return base;
  if (j.scenario === "fail" && t >= QUEUE_S + 3) {
    return { ...base, status: "failed", stage: "transcription", progress: 5, queuePosition: null, errorCode: "AUDIO_INVALID", errorMessage: "The audio file appears to be corrupt or unreadable.", finishedAt: j.createdAt + (QUEUE_S + 3) * 1000 };
  }
  if (j.scenario === "retry" && t >= 16 && t < 24) {
    return { ...base, status: "queued", stage: "summary", progress: 55, retryCount: 1, queuePosition: null };
  }
  const extra = j.scenario === "retry" ? 8 : 0;
  const runT = t - QUEUE_S - (j.scenario === "retry" && t >= 24 ? extra : 0);
  if (runT >= RUN_S) {
    return { ...base, status: "completed", stage: "mind_map", progress: 100, retryCount: j.scenario === "retry" ? 1 : 0, queuePosition: null, finishedAt: j.createdAt + (QUEUE_S + RUN_S + extra) * 1000 };
  }
  const progress = Math.min(99, Math.round(5 + (runT / RUN_S) * 95));
  const stage: JobStage = progress < 55 ? "transcription" : progress < 70 ? "summary" : progress < 85 ? "action_items" : "mind_map";
  return { ...base, status: "processing", stage, progress, retryCount: j.scenario === "retry" && t >= 24 ? 1 : 0, queuePosition: null };
}

function titleOf(j: MockJob, d: Derived) {
  if (d.status === "completed" && j.title) return j.title;
  if (d.status === "completed") return "Notes: " + j.originalFilename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return j.originalFilename;
}

function items(j: MockJob): ActionItem[] {
  if (j.scenario === "empty") return [];
  return ITEMS.map(([text, assignee, dueText], i) => ({
    id: `${j.id}-${i}`,
    position: i,
    text,
    assignee,
    dueText,
    isDone: !!j.done[`${j.id}-${i}`],
  }));
}

function mask(key: string) {
  return key.length <= 7 ? "***" : `${key.slice(0, 3)}...${key.slice(-4)}`;
}

// ---------- billing ----------
const DEMO_FREE_USED_SEC = 22 * 60;

/** Simplified for the demo: new recordings use plans first, then the free quota. */
function billing(s: MockState, email: string): BillingResponse {
  const now = new Date();
  const own = s.jobs.filter((j) => j.userEmail === email && !j.id.startsWith("cm4demo")).map((j) => ({ sec: j.audioDurationSec, status: derive(j).status }));
  let used = own.filter((j) => j.status === "completed").reduce((n, j) => n + j.sec, 0);
  const reservedSec = own.filter((j) => j.status === "queued" || j.status === "processing").reduce((n, j) => n + j.sec, 0);
  let left = 0;
  const grants = (s.grants ?? [])
    .filter((g) => g.userEmail === email)
    .map((g) => {
      const running = !g.cancelled && new Date(g.startsAt) <= now && new Date(g.expiresAt) > now;
      const usedSec = running ? Math.min(used, g.quotaSec) : 0;
      used -= usedSec;
      if (running) left += g.quotaSec - usedSec;
      return grantView(g, usedSec);
    });
  const usedSec = Math.min(FREE_QUOTA_SEC, DEMO_FREE_USED_SEC + used);
  return {
    free: { limitSec: FREE_QUOTA_SEC, usedSec, resetsAt: freeMonthEnd(now).toISOString() },
    reservedSec,
    availableSec: Math.max(0, left + FREE_QUOTA_SEC - usedSec - reservedSec),
    grants: grants.reverse(),
    contact: { kind: "whatsapp", value: "6281200000000" },
  };
}

function grantView({ cancelled, ...g }: MockGrant, usedSec: number): AdminGrantItem {
  const status = grantStatus({ startsAt: new Date(g.startsAt), expiresAt: new Date(g.expiresAt), cancelledAt: cancelled ? new Date() : null, quotaSec: g.quotaSec, usedSec }, new Date());
  return { ...g, usedSec, status };
}

// ---------- router ----------
export async function mockRequest(method: Method, rawPath: string, body: unknown): Promise<RawResponse> {
  await new Promise((r) => setTimeout(r, 250 + Math.random() * 250));
  const s = load();
  const res = route(s, method, rawPath, (body ?? {}) as Record<string, unknown>);
  save(s);
  return res;
}

function route(s: MockState, method: Method, rawPath: string, b: Record<string, unknown>): RawResponse {
  const url = new URL(rawPath, "http://mock");
  const p = url.pathname;
  const q = url.searchParams;
  const m = (re: RegExp) => p.match(re);
  const userGuard = () => (s.userEmail ? null : fail(401, "UNAUTHORIZED", "Please sign in."));
  const adminGuard = () => (s.adminEmail ? null : fail(401, "UNAUTHORIZED", "Please sign in as admin."));

  // Public
  if (method === "GET" && p === "/api/public/status") return ok({ emailReady: !!s.email, googleReady: true });

  if (method === "POST" && p === "/api/auth/request") {
    if (!s.email) return fail(503, "EMAIL_NOT_CONFIGURED", "Email delivery is not configured.");
    const email = String(b.email ?? "").trim().toLowerCase();
    if (email.includes("fail")) {
      logEmail(s, "LOGIN", email, false);
      return fail(502, "EMAIL_SEND_FAILED", "We couldn't send the email.");
    }
    s.pending = { email, attempts: 0, sentAt: Date.now(), consumed: false };
    logEmail(s, "LOGIN", email, true);
    return ok({ ok: true });
  }

  if (method === "POST" && p === "/api/auth/verify-otp") {
    const pend = s.pending;
    const email = String(b.email ?? "").toLowerCase();
    if (!pend || pend.email !== email || pend.consumed || Date.now() - pend.sentAt > 10 * MIN || pend.attempts >= 5) {
      return fail(410, "CODE_EXPIRED", "This code has expired or was already used.");
    }
    pend.attempts += 1;
    if (String(b.code) !== "123456") {
      const left = 5 - pend.attempts;
      if (left <= 0) return fail(410, "CODE_EXPIRED", "Too many attempts. Request a new code.");
      return fail(400, "INVALID_CODE", "That code isn't right.", { attemptsLeft: left });
    }
    pend.consumed = true;
    s.userEmail = email;
    return ok({ user: { id: "u_" + email, email } });
  }

  // Stands in for the redirect to Google, which has no backend in demo mode.
  if (method === "POST" && p === "/api/auth/google-demo") {
    s.userEmail = "dana@gmail.com";
    return ok({ user: { id: "u_dana@gmail.com", email: s.userEmail } });
  }

  if (method === "POST" && p === "/api/auth/verify-link") {
    const token = String(b.token ?? "");
    if (!token || token === "expired" || s.pending?.consumed) return fail(410, "LINK_EXPIRED", "This link has expired or was already used.");
    const email = s.pending?.email ?? "dana@company.com";
    if (s.pending) s.pending.consumed = true;
    s.userEmail = email;
    return ok({ user: { id: "u_" + email, email } });
  }

  if (method === "POST" && p === "/api/admin/auth/login") {
    const email = String(b.email ?? "").toLowerCase();
    if (email !== "admin@example.com" || String(b.password ?? "").length < 12) {
      return fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    }
    s.adminEmail = email;
    return ok({ admin: { id: "a1", email } });
  }

  // User
  if (p === "/api/auth/logout" && method === "POST") {
    s.userEmail = null;
    return ok(null, 204);
  }
  if (p.startsWith("/api/jobs") || p === "/api/me" || p === "/api/billing" || p.startsWith("/api/support")) {
    const g = userGuard();
    if (g) return g;
    const me = s.userEmail as string;

    if (method === "GET" && p === "/api/me") {
      return ok({ user: { id: "u_" + me, email: me }, aiReady: !!s.ai.primary, maxUploadSize: DEFAULT_MAX_UPLOAD_SIZE });
    }
    if (method === "GET" && p === "/api/billing") return ok(billing(s, me));
    if (p === "/api/support/read") return ok(null, 204);
    if (p === "/api/support") {
      const chat = (s.support ??= { enabled: true, messages: [], human: false, unread: 0 });
      if (method === "POST") {
        const body = String(b.message);
        if (body.includes("error")) return fail(502, "SUPPORT_UNAVAILABLE", "Your message could not be delivered.");
        const at = new Date().toISOString();
        chat.messages.push({ id: id(), sender: "USER", body, createdAt: at });
        if (!chat.human) chat.messages.push({ id: id(), sender: "AI", body: "Demo: this is where the assistant's answer appears.", createdAt: at });
        if (/team|tim|orang|person/i.test(body)) chat.human = true;
      }
      return ok(chat);
    }
    if (method === "GET" && p === "/api/jobs") {
      const list = s.jobs
        .filter((j) => j.userEmail === me)
        .sort((a, b2) => b2.createdAt - a.createdAt)
        .map((j) => {
          const d = derive(j);
          return { id: j.id, title: titleOf(j, d), status: d.status, createdAt: new Date(j.createdAt).toISOString(), audioDurationSec: d.status === "queued" && !d.retryCount ? null : j.audioDurationSec };
        });
      return ok({ items: list, nextCursor: null });
    }
    let mm = m(/^\/api\/jobs\/([^/]+)$/);
    const find = (jid: string) => s.jobs.find((j) => j.id === jid && j.userEmail === me);
    if (method === "GET" && mm) {
      const j = find(decodeURIComponent(mm[1]!));
      if (!j) return fail(404, "NOT_FOUND", "Note not found.");
      const d = derive(j);
      const doneAll = d.status === "completed";
      return ok({
        job: {
          id: j.id,
          title: titleOf(j, d),
          originalFilename: j.originalFilename,
          mimeType: j.mimeType,
          fileSizeBytes: j.fileSizeBytes,
          audioDurationSec: d.status === "queued" && !d.retryCount ? null : j.audioDurationSec,
          status: d.status,
          stage: d.stage,
          progress: d.progress,
          retryCount: d.retryCount,
          errorCode: d.errorCode,
          errorMessage: d.errorMessage,
          createdAt: new Date(j.createdAt).toISOString(),
          finishedAt: d.finishedAt ? new Date(d.finishedAt).toISOString() : null,
        },
        result: {
          transcript: doneAll ? TRANSCRIPT : null,
          summaryMarkdown: doneAll ? SUMMARY : null,
          mindMapMarkdown: doneAll ? MINDMAP(titleOf(j, d)) : null,
          participants: doneAll ? ["Sekar", "Bima"] : [],
          transcriptStarts: doneAll ? TRANSCRIPT.split("\n\n").map((_, i) => i * 67) : [],
        },
        actionItems: doneAll ? items(j) : [],
      });
    }
    mm = m(/^\/api\/jobs\/([^/]+)$/);
    if (method === "DELETE" && mm) {
      const j = find(decodeURIComponent(mm[1]!));
      if (!j) return fail(404, "NOT_FOUND", "Note not found.");
      const { status } = derive(j);
      if (status !== "completed" && status !== "failed") return fail(409, "NOTE_IN_PROGRESS", "This note is still being processed.");
      s.jobs = s.jobs.filter((other) => other !== j);
      return { status: 204, body: null };
    }
    mm = m(/^\/api\/jobs\/([^/]+)\/status$/);
    if (method === "GET" && mm) {
      const j = find(decodeURIComponent(mm[1]!));
      if (!j) return fail(404, "NOT_FOUND", "Note not found.");
      const d = derive(j);
      return ok({ status: d.status, stage: d.stage, progress: d.progress, queuePosition: d.queuePosition, retryCount: d.retryCount, errorCode: d.errorCode, errorMessage: d.errorMessage });
    }
    mm = m(/^\/api\/jobs\/([^/]+)\/action-items\/([^/]+)$/);
    if (method === "PATCH" && mm) {
      const j = find(decodeURIComponent(mm[1]!));
      const itemId = decodeURIComponent(mm[2]!);
      if (!j || !items(j).some((i) => i.id === itemId)) return fail(404, "NOT_FOUND", "Not found.");
      if (typeof window !== "undefined" && window.localStorage.getItem("an_mock_fail_patch") === "1") {
        return fail(500, "INTERNAL", "Couldn't save.");
      }
      j.done[itemId] = !!b.isDone;
      return ok({ actionItem: items(j).find((i) => i.id === itemId) });
    }
  }

  // Admin
  if (p.startsWith("/api/admin")) {
    if (method === "POST" && p === "/api/admin/auth/logout") {
      s.adminEmail = null;
      return ok(null, 204);
    }
    const g = adminGuard();
    if (g) return g;

    if (method === "GET" && p === "/api/admin/me") return ok({ admin: { id: "a1", email: s.adminEmail } });
    if (method === "GET" && p === "/api/admin/config/ai") return ok({ primary: s.ai.primary, fallback: s.ai.fallback });

    let mm = m(/^\/api\/admin\/config\/ai\/(primary|fallback)$/);
    if (method === "PUT" && mm) {
      const role = mm[1] as "primary" | "fallback";
      const input = b as unknown as AiConfigInput;
      const prev = s.ai[role];
      if (!input.apiKey && (!prev || prev.baseUrl !== input.baseUrl)) {
        return fail(400, "API_KEY_REQUIRED", prev ? "The base URL changed, so enter the API key again." : "An API key is required.");
      }
      const textBaseUrl = input.textBaseUrl ?? null;
      if (textBaseUrl && !input.textApiKey && prev?.textBaseUrl !== textBaseUrl) {
        return fail(400, "TEXT_API_KEY_REQUIRED", "An API key is required for the text provider.");
      }
      const cfg: AiProviderConfigView = {
        role: role.toUpperCase() as ProviderRole,
        baseUrl: input.baseUrl,
        apiKeyMask: input.apiKey ? mask(input.apiKey) : (prev?.apiKeyMask ?? "***"),
        transcriptionModel: input.transcriptionModel,
        textModel: input.textModel,
        textBaseUrl,
        textApiKeyMask: !textBaseUrl ? null : input.textApiKey ? mask(input.textApiKey) : (prev?.textApiKeyMask ?? "***"),
        pricePerAudioMinuteUsd: input.pricePerAudioMinuteUsd ?? null,
        pricePer1mInputTokensUsd: input.pricePer1mInputTokensUsd ?? null,
        pricePer1mOutputTokensUsd: input.pricePer1mOutputTokensUsd ?? null,
        updatedAt: new Date().toISOString(),
      };
      s.ai[role] = cfg;
      return ok({ config: cfg });
    }
    if (method === "DELETE" && p === "/api/admin/config/ai/fallback") {
      s.ai.fallback = null;
      return ok(null, 204);
    }
    mm = m(/^\/api\/admin\/config\/ai\/(primary|fallback)\/(models|test)$/);
    if (method === "POST" && mm) {
      const tid = "t_" + id();
      s.tasks[tid] = { kind: mm[2] === "models" ? "models" : "test", createdAt: Date.now(), transcriptionModel: (b.transcriptionModel as string | undefined) ?? s.ai[mm[1] as "primary"]?.transcriptionModel };
      return ok({ taskId: tid }, 202);
    }
    mm = m(/^\/api\/admin\/tasks\/([^/]+)$/);
    if (method === "GET" && mm) {
      const t = s.tasks[decodeURIComponent(mm[1]!)];
      if (!t) return fail(404, "NOT_FOUND", "Task not found.");
      if (Date.now() - t.createdAt < 1800) return ok({ state: "pending" });
      if (t.kind === "models") return ok({ state: "done", result: { models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "whisper-1", "gpt-4o-transcribe", "gpt-4o-mini-transcribe"] } });
      const bad = (t.transcriptionModel ?? "").includes("2");
      return ok({
        state: "done",
        result: {
          text: { ok: true, durationMs: 820, error: null },
          transcription: bad ? { ok: false, durationMs: null, error: `404 — model "${t.transcriptionModel}" not found at this provider` } : { ok: true, durationMs: 1400, error: null },
        },
      });
    }
    if (method === "GET" && p === "/api/admin/config/email") {
      return ok(s.email ? { apiKeyMask: s.email.apiKeyMask, senderName: s.email.senderName, senderEmail: s.email.senderEmail } : null);
    }
    if (method === "PUT" && p === "/api/admin/config/email") {
      const input = b as unknown as EmailConfigInput;
      if (!input.apiKey && !s.email) return fail(400, "API_KEY_REQUIRED", "An API key is required.");
      s.email = {
        apiKeyMask: input.apiKey ? mask(input.apiKey) : (s.email?.apiKeyMask ?? "***"),
        senderName: input.senderName,
        senderEmail: input.senderEmail,
        updatedAt: new Date().toISOString(),
      };
      return ok({ config: { apiKeyMask: s.email.apiKeyMask, senderName: s.email.senderName, senderEmail: s.email.senderEmail } });
    }
    if (method === "POST" && p === "/api/admin/config/email/test") {
      if (!s.email) return fail(503, "EMAIL_NOT_CONFIGURED", "Save a Resend configuration first.");
      const to = String(b.to ?? "");
      if (to.includes("fail")) {
        logEmail(s, "TEST", to, false);
        return fail(502, "EMAIL_SEND_FAILED", "Resend rejected the message: the sender domain isn't verified.");
      }
      const log = logEmail(s, "TEST", to, true);
      return ok({ status: "SENT", providerMessageId: log.providerMessageId });
    }
    if (method === "GET" && p === "/api/admin/jobs") {
      const status = q.get("status");
      const limit = Number(q.get("limit") ?? 25);
      const rows: AdminJobItem[] = s.jobs
        .slice()
        .sort((a, b2) => b2.createdAt - a.createdAt)
        .map((j) => {
          const d = derive(j);
          return {
            id: j.id,
            status: d.status,
            stage: d.stage,
            userEmail: j.userEmail,
            audioDurationSec: d.status === "queued" && !d.retryCount ? null : j.audioDurationSec,
            processingTimeSec: d.finishedAt ? Math.round((d.finishedAt - j.createdAt) / 1000 - QUEUE_S) : null,
            providerUsed: d.status === "completed" ? j.providerUsed : d.status === "queued" ? null : "PRIMARY",
            retryCount: d.retryCount,
            watchdogCount: 0,
            errorCode: d.errorCode,
            errorMessage: d.errorMessage,
            createdAt: new Date(j.createdAt).toISOString(),
            stageProviders: d.status === "queued" || d.errorCode === "AUDIO_INVALID" ? null : { transcription: { role: "PRIMARY" as const, host: "api.openai.com", model: "whisper-1" } },
          };
        })
        .filter((r) => !status || r.status === status);
      return ok({ items: rows.slice(0, limit), nextCursor: null });
    }
    if (method === "GET" && p === "/api/admin/usage") {
      const from = Date.parse((q.get("from") ?? "1970-01-01") + "T00:00:00Z");
      const to = Date.parse((q.get("to") ?? "2999-12-31") + "T23:59:59Z");
      const rate = Number(s.ai.primary?.pricePerAudioMinuteUsd ?? 0);
      const by = new Map<string, { jobCount: number; audioMinutes: number; cost: number }>();
      for (const j of s.jobs) {
        const d = derive(j);
        if (d.status !== "completed" || !d.finishedAt || d.finishedAt < from || d.finishedAt > to) continue;
        const e = by.get(j.userEmail) ?? { jobCount: 0, audioMinutes: 0, cost: 0 };
        e.jobCount += 1;
        e.audioMinutes += Math.round(j.audioDurationSec / 60);
        e.cost += (j.audioDurationSec / 60) * rate + 0.004;
        by.set(j.userEmail, e);
      }
      const rows = [...by.entries()].map(([email, e]) => ({ userId: "u_" + email, userEmail: email, jobCount: e.jobCount, audioMinutes: e.audioMinutes, estimatedCostUsd: e.cost.toFixed(6) }));
      rows.sort((a, b2) => b2.jobCount - a.jobCount);
      const totals = rows.reduce((t, r) => ({ jobCount: t.jobCount + r.jobCount, audioMinutes: t.audioMinutes + r.audioMinutes, cost: t.cost + Number(r.estimatedCostUsd) }), { jobCount: 0, audioMinutes: 0, cost: 0 });
      return ok({ items: rows, totals: { jobCount: totals.jobCount, audioMinutes: totals.audioMinutes, estimatedCostUsd: totals.cost.toFixed(6) } });
    }
    if (method === "GET" && p === "/api/admin/email-logs") {
      const type = q.get("type");
      const status = q.get("status");
      const rows = s.emails.filter((e) => (!type || e.type === type) && (!status || e.status === status)).sort((a, b2) => b2.createdAt.localeCompare(a.createdAt));
      return ok({ items: rows, nextCursor: null });
    }
    if (method === "GET" && p === "/api/admin/plans") {
      const used = new Map([...new Set((s.grants ?? []).map((g) => g.userEmail))].flatMap((email) => billing(s, email).grants.map((g) => [g.id, g.usedSec] as const)));
      return ok({ items: (s.grants ?? []).map((g) => grantView(g, used.get(g.id) ?? 0)).reverse(), nextCursor: null });
    }
    if (method === "POST" && p === "/api/admin/plans") {
      const input = b as unknown as GrantInput;
      const email = input.email.toLowerCase();
      if (!s.jobs.some((j) => j.userEmail === email) && s.userEmail !== email) return fail(404, "USER_NOT_FOUND", "No account uses this email address. The user has to sign in once first.");
      const ends = (s.grants ?? []).filter((g) => g.userEmail === email && !g.cancelled && g.plan !== "PACK").map((g) => Date.parse(g.expiresAt));
      const startsAt = new Date(input.afterCurrent ? Math.max(Date.now(), ...ends) : Date.now());
      const { priceIdr, quotaSec } = PLANS[input.plan];
      const grant: MockGrant = { id: id(), userEmail: email, plan: input.plan, priceIdr, quotaSec, startsAt: startsAt.toISOString(), expiresAt: planExpiry(input.plan, startsAt).toISOString(), createdAt: new Date().toISOString(), note: input.note ?? null, cancelled: false };
      (s.grants ??= []).push(grant);
      return ok({ grant: grantView(grant, 0) }, 201);
    }
    mm = m(/^\/api\/admin\/plans\/([^/]+)$/);
    if (method === "DELETE" && mm) {
      const grant = (s.grants ?? []).find((g) => g.id === decodeURIComponent(mm![1]!) && !g.cancelled);
      if (!grant) return fail(404, "NOT_FOUND", "Plan not found or already cancelled.");
      grant.cancelled = true;
      return ok(null, 204);
    }
    if (method === "GET" && p === "/api/admin/queue-health") {
      if (typeof window !== "undefined" && window.localStorage.getItem("an_mock_queue_down") === "1") {
        return fail(503, "QUEUE_UNAVAILABLE", "Can't reach Redis.");
      }
      const ds = s.jobs.map((j) => derive(j));
      return ok({
        waiting: ds.filter((d) => d.status === "queued" && !d.retryCount).length,
        active: ds.filter((d) => d.status === "processing").length,
        delayed: ds.filter((d) => d.status === "queued" && d.retryCount > 0).length,
        failed: ds.filter((d) => d.status === "failed").length,
      });
    }
  }

  return fail(404, "NOT_FOUND", `No mock for ${method} ${p}`);
}

function logEmail(s: MockState, type: EmailType, to: string, sent: boolean): EmailLogItem {
  const e: EmailLogItem = {
    id: id(),
    type,
    toEmail: to,
    status: sent ? "SENT" : "FAILED",
    providerMessageId: sent ? "re_msg_" + Math.random().toString(16).slice(2, 10) : null,
    errorMessage: sent ? null : "422 — sender domain not verified",
    createdAt: new Date().toISOString(),
  };
  s.emails.unshift(e);
  return e;
}

export function mockUpload(file: File): RawResponse {
  const s = load();
  if (!s.userEmail) return fail(401, "UNAUTHORIZED", "Please sign in.");
  if (!s.ai.primary) return fail(503, "AI_NOT_CONFIGURED", "Uploads are paused until processing is set up.");
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) return fail(415, "UNSUPPORTED_FORMAT", "Unsupported format.");
  if (file.size > DEFAULT_MAX_UPLOAD_SIZE) return fail(413, "FILE_TOO_LARGE", "File too large.");
  const name = file.name.toLowerCase();
  const audioDurationSec = 600 + Math.round(Math.random() * 2400);
  const { availableSec } = billing(s, s.userEmail);
  if (audioDurationSec > availableSec) return fail(402, "QUOTA_EXCEEDED", "Not enough quota.", { neededSec: audioDurationSec, availableSec });
  const j: MockJob = {
    id: id(),
    userEmail: s.userEmail,
    originalFilename: file.name,
    title: null,
    mimeType: file.type || "audio/mpeg",
    fileSizeBytes: file.size,
    audioDurationSec,
    createdAt: Date.now(),
    scenario: name.includes("corrupt") ? "fail" : name.includes("retry") ? "retry" : name.includes("empty") ? "empty" : "ok",
    providerUsed: name.includes("retry") ? "FALLBACK" : "PRIMARY",
    done: {},
  };
  s.jobs.push(j);
  save(s);
  return { status: 202, body: { jobId: j.id } };
}

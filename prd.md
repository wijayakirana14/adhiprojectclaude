# RecordCraft - Product Requirements Document (v1)

Status: v1 is live (section 17); this document remains the contract. "MUST" and "MUST NOT" are binding for design and implementation.

## 1. Overview & Problem Statement

RecordCraft is a web application that turns a meeting audio recording into four outputs:

1. Transcript
2. Executive summary
3. Interactive mind map
4. Action items as a checkable to-do list

**Problem.** Meeting recordings are rarely replayed, so decisions and commitments get lost and manual note-taking is slow and incomplete.

**Solution.** The user uploads one audio file, a background worker processes it, and the user receives structured, reviewable output plus an email when it is ready.

## 2. Goals & Non-Goals

### Goals

- A user goes from email address to first processed note without creating a password.
- Every accepted upload ends in `completed` or `failed`; no job stays stuck indefinitely.
- The admin configures AI and email providers at runtime without a restart or redeploy.
- A fresh VPS deploy works from `docker-compose.yml` plus bootstrap environment variables only.
- Usage data is recorded accurately enough to support billing in v2.

### Non-Goals (MUST NOT be built in v1)

- Payment gateway, checkout and automatic charges. Plans and quotas exist; the admin activates a plan by hand after receiving the payment.
- Speaker diarization.
- Team workspaces, sharing, and permissions.
- Realtime or in-browser recording.
- Export to PDF.
- UI languages other than English and Indonesian.
- Multiple admins and granular roles; there is one admin level only.
- External object storage; v1 uses a local volume.
- Multi-host horizontal scaling.

## 3. Target Users & Roles

| Role | Who | Authentication | Can do | Cannot do |
|---|---|---|---|---|
| End user | Anyone who records meetings | Passwordless: Google account, magic link or 6-digit OTP | Upload audio, track progress, read results, check action items, browse own history | See other users' data, access `/admin` |
| Admin | Operator of the deployment | Email + password, fully separate from end-user auth | Configure AI and Resend, test configuration, view jobs, usage, email log, queue health | Read note content (transcript, summary, mind map, action items) |

The two roles use separate tables, session cookies, and route guards, so a flaw in one auth path does not grant access through the other.

## 4. User Flow

### End user

```
[Landing /]
     |
     v
[/login] -- Resend and Google both not configured --> [State: "Service not ready"] (form hidden)
     |
     +-- "Continue with Google" (when configured) -> Google -> [/dashboard]
     |
     | enter email -> "Send code"
     v
[Check your email] -- resend (after 60s) --> [Check your email]
     |
     +-- type 6-digit OTP ---------------------------+
     |                                               |
     +-- click magic link -> [/auth/verify] -> "Sign in" button
                                                     |
                      invalid / expired / used ------+--> [Error + "Request new code"]
                                                     |
                                                     v
[/dashboard] (sidebar: note history | main: dropzone)
     |
     | AI not configured --> dropzone disabled + explicit message
     | wrong type / too large --> inline error, nothing created
     |
     | drop file -> upload progress bar -> 202 {jobId}
     v
[/notes/:jobId]  status = queued      (queue position if available)
     |
     v
[/notes/:jobId]  status = processing  (poll every 4s)
     |           Transcribing -> Summarizing -> Action items -> Mind map
     |
     +--> failed    --> [Error message + "Upload another file"] + failure email
     |
     +--> completed --> success email
                          |
                          v
                 [ Transcript | Summary | Mind Map | Action Items ]
```

### Admin

```
[/admin/login] -> email + password -> [/admin Overview: queue health + jobs]
                                           |
        +----------------+-----------------+-----------------+
        v                v                 v                 v
   [Settings]         [Jobs]           [Usage]          [Email log]
     AI primary:   enter URL + key -> Fetch models -> pick models -> Test connection -> Save
     AI fallback:  same fields, optional
     Resend:       key + sender -> Save -> Send test email (manual recipient)
```

### Screen inventory (input for UI prototyping)

| Route | Screen | Required states |
|---|---|---|
| `/` | Landing with one CTA to `/login` | default; signed in (buttons lead to `/dashboard`) |
| `/id` | The same landing page in Indonesian | default; signed in |
| `/pricing`, `/id/harga` | Public price list from the plan catalogue, English and Indonesian | sales closed, sales open; signed in |
| `/login` | Google button (when configured) and email form, then OTP input | ready, Google cancelled, Google failed, Google address not accepted, service not ready, sending, code sent, send failed, wrong code, expired |
| `/privacy` | Public privacy policy, Indonesian and English | default |
| `/terms` | Public terms of service with the refund rule (no refunds), Indonesian and English | default |
| `/auth/verify` | Magic link confirmation | ready, verifying, invalid or expired |
| `/dashboard` | Sidebar history + dropzone | empty history, with history, delete confirmation, delete error, quota left, quota used up, quota exceeded, AI not configured, drag over, uploading, upload error |
| `/notes/:jobId` | Progress view or result tabs | queued, processing (4 stages), retrying, failed, completed, not found |
| `/notes/:jobId` Transcript tab | Header with upload date and duration, then text with a start time per paragraph (when known); copy and download (.docx or .txt) | default, copied, downloaded |
| `/notes/:jobId` Summary tab | Minutes layout: header (upload date, duration, participants mentioned), lettered sections, follow-up table from the action items; copy and download (.docx or .txt) | default, copied, downloaded |
| `/notes/:jobId` Mind Map tab | Markmap canvas: zoom, pan, collapse, fit; copy as text outline, download the full map as PNG | default, copied, downloaded |
| `/notes/:jobId` Action Items tab | Checkbox list with optional assignee and due text; copy and download (.docx or .txt) | default, copied, downloaded, all done, none found, save error |
| `/admin/login` | Email + password form | default, invalid credentials |
| `/admin` | Queue health cards + recent jobs | default, empty, queue unavailable |
| `/admin/jobs` | Job table with status filter | default, empty, error detail expanded |
| `/admin/usage` | Per-user totals for a date range | default, empty |
| `/admin/plans` | Form to activate a plan; table of plans | default, empty, confirm, unknown account, cancelled |
| `/admin/emails` | Email log table | default, empty |
| User pages | Help chat: round button at the bottom right opening a panel (full width on phones) | hidden when not configured, empty, writing an answer, handed to the team, unread badge, send error, limit reached |
| `/billing` | Quota left, plan catalogue, plan history | free only, with plans, sales closed, load error |
| `/admin/settings` | AI primary, AI fallback, Resend forms | unconfigured, saved (masked key), testing, test passed, test failed |

The public and user pages are available in English and Indonesian, switchable by the user and remembered in a cookie; English is the default at `/`, and Indonesian has its own address, `/id`, so search engines can index both; the admin console and emails are English only. The UI is responsive down to 360px, and the sidebar collapses into a drawer on mobile.

## 5. Feature Requirements

P0 blocks the release; P1 ships in v1 but may be built after all P0 items.

| Feature | Description | Priority |
|---|---|---|
| Passwordless auth | One email containing a magic link and a 6-digit OTP; single use; 10-minute expiry; max 5 OTP attempts | P0 |
| Google sign-in | Optional alternative to the email code; the same address maps to the same account | P1 |
| Service-not-ready state | Login page shows a clear state instead of erroring when neither Resend nor Google is configured | P0 |
| Audio upload | Dropzone; mp3, m4a, wav, mpeg; max `MAX_UPLOAD_SIZE` (default 100 MB); streamed to disk | P0 |
| Upload guard | Upload rejected with an explicit message when AI is unconfigured; no job created | P0 |
| Processing pipeline | Worker runs transcription, summary, action items, mind map | P0 |
| Retry and fallback | Fallback provider and exponential backoff for transient errors only | P0 |
| Watchdog | Requeues stalled jobs, max 3 times | P0 |
| Progress view | 4-second polling showing status and current stage | P0 |
| Queue position | Shows position while waiting, when available | P1 |
| Transcript view | Full text with copy button | P0 |
| Summary view | Executive summary rendered from Markdown | P0 |
| Mind map viewer | Interactive Markmap with zoom, pan, collapse, fit | P0 |
| Action items | Checkbox list; state persists | P0 |
| Copy and download | Every output can be copied as text and downloaded: Word (`.docx`) or `.txt`, chosen by the user, for summary, transcript and action items; `.png` for the mind map; files are made in the browser | P1 |
| Note history | Sidebar list of the user's jobs, newest first | P0 |
| Recording quota | 1 free hour per calendar month (Asia/Jakarta) plus purchased plans; checked before a job is created, charged only on completion | P1 |
| Plans | One-time pack (5 h, 90 days, Rp25,000), Personal (10 h, 30 days, Rp49,000), Pro (25 h, 30 days, Rp119,000); all features in every plan; no automatic renewal | P1 |
| Plan activation | The admin activates or cancels a plan for an account | P1 |
| Delete note | The owner deletes a completed or failed note after a confirmation; removes its files and content, keeps usage totals | P1 |
| Help chat | Signed-in users ask questions in the dashboard; the AI answers first, and the team takes over from Telegram through n8n | P1 |
| Result emails | Success and failure notifications | P0 |
| Admin auth | Email + password, independent of email delivery | P0 |
| AI configuration | Primary and optional fallback: base URL, API key, transcription model, text model, and optionally a separate base URL and key for the text model | P0 |
| Fetch models | Loads the model list from the provider into the model selectors | P1 |
| Test connection | Verifies each AI provider through the worker | P0 |
| Resend configuration | API key, sender name, sender email, plus "Send test email" | P0 |
| Job list | Status, user, audio duration, processing time, provider, retries, error | P0 |
| Usage log | Job count and estimated cost per user per period | P1 |
| Price rates | Optional per-provider rates used to estimate cost | P1 |
| Email log | Status of login, result, and test emails | P1 |
| Queue health | Waiting, active, and failed counts | P1 |
| Deployment | `docker-compose.yml`, single Dockerfile, initial migration, idempotent seed | P0 |

## 6. Tech Stack

Locked. Do not substitute.

| Layer | Technology | Reason |
|---|---|---|
| Web framework | Next.js (App Router) | One codebase serves both UIs and the API. |
| Language | TypeScript (strict) | Shared types keep web and worker contracts aligned. |
| Styling | Tailwind CSS | Utility classes map directly from prototype to code. |
| API | Next.js Route Handlers | No separate API server is needed at this scale. |
| Worker | Node.js + BullMQ | Long-running AI work stays off the request path with built-in retry primitives. |
| Database | PostgreSQL | Reliable relational store for jobs, configuration, and usage. |
| ORM | Prisma | Typed client and committed, replayable migrations. |
| Queue broker | Redis | Required by BullMQ. |
| Email | Resend | Simple API for login codes and notifications. |
| AI | OpenAI-compatible API | Providers can be swapped by changing base URL and models. |
| Mind map | Markmap | Renders interactive maps directly from Markdown. |
| Audio processing | ffmpeg / ffprobe | Transcription APIs cap request size, so audio must be probed and split. |
| Deployment | Docker + Docker Compose | One reproducible artifact for a single VPS. |

## 7. System Architecture

```
                          Internet
                             |
                             | HTTPS (custom domain, Let's Encrypt)
                             v
                 +-----------------------+
                 | Dokploy Traefik proxy |
                 +-----------+-----------+
                             |  only route: web:3000
                             v
  +--------------------------------------------------------------------+
  | Single VPS - Docker Compose (private network)                      |
  |                                                                    |
  |   +----------------+   add jobs, read counts   +---------------+   |
  |   |      web       | ------------------------> |     redis     |   |
  |   | Next.js UI/API |                           | BullMQ broker |   |
  |   +--+----------+--+                           +-------+-------+   |
  |      |          |                                      ^           |
  |      |          |                         consume jobs |           |
  |      |          |                                      |           |
  |      |          |  SQL    +--------+   SQL     +-------+-------+   |
  |      |          +-------> |   db   | <-------- |    worker     |---+--> AI provider
  |      |                    | Postgres|          | BullMQ, no    |   |    (primary / fallback)
  |      |                    +--------+           | HTTP port     |---+--> Resend (results)
  |      |                        ^                +-------+-------+   |
  |      |                        | migrate + seed         |           |
  |      |                    +---+-----+                  |           |
  |      |                    | migrate | (one-shot, exits)|           |
  |      |                    +---------+                  |           |
  |      |  write uploads                    read audio,   |           |
  |      v                                   write outputs v           |
  |   +----------------------------------------------------------+     |
  |   | named volume "appdata" mounted at /data (web AND worker) |     |
  |   +----------------------------------------------------------+     |
  +--------------------------------------------------------------------+
         |
         +--> Resend (login codes and test email, sent by web)
```

### Service rules

| Service | Command | Exposes | Rule |
|---|---|---|---|
| `web` | `next start` | 3000, internal, routed by proxy | Writes jobs to the queue; MUST NOT call any AI provider. |
| `worker` | `node dist/worker.js` | nothing | The only service that calls AI providers. |
| `migrate` | `prisma migrate deploy && node dist/seed.js` | nothing | Runs once and exits. |
| `db` | postgres image | nothing | Private network only. |
| `redis` | redis image | nothing | `appendonly yes`, `maxmemory-policy noeviction`, so queued jobs survive restarts. |

### Communication rules

| Rule | Reason |
|---|---|
| "Test connection" and "Fetch models" are enqueued on `admin-tasks` and executed by `worker`; the admin UI polls for the result. | This keeps the rule that `web` never calls an AI provider. |
| `web` calls Resend directly for login and test emails only. | The person waiting needs an immediate success or failure. |
| `worker` sends result notification emails. | They are a consequence of job completion. |
| AI and Resend configuration is read from the database at the start of every job and request, never cached across jobs. | Changes apply without restart. |
| `APP_SECRET` MUST be identical in every service. | Different values make credential decryption fail. |
| `/data` is the same mount path in `web` and `worker`. | Stored file paths resolve identically in both containers. |

### Queues

| Queue | Producer | Consumer | Concurrency |
|---|---|---|---|
| `pipeline` | `web`, watchdog | `worker` | `WORKER_CONCURRENCY` (default 2) |
| `admin-tasks` | `web` | `worker` | 1, separate so tests never wait behind long audio jobs |
| `maintenance` | `worker` scheduler | `worker` | 1, runs the watchdog every 5 minutes |

### Repository layout

One repository and one multi-stage Dockerfile; no monorepo or workspaces.

```
.
|-- Dockerfile
|-- docker-compose.yml
|-- .env.example
|-- package.json
|-- prisma/
|   |-- schema.prisma
|   |-- migrations/          (committed)
|   `-- seed.ts
`-- src/
    |-- app/                 (pages + Route Handlers: web only)
    |-- components/
    |-- worker/              (BullMQ processors, watchdog: worker only)
    `-- shared/              (imported by web, worker, seed)
        |-- db/              (Prisma client)
        |-- crypto/          (credential encryption, hashing)
        |-- ai/              (provider client, error classification, fallback)
        |-- email/           (Resend client, templates, logging)
        |-- queue/           (queue names, payload types)
        |-- storage/         (volume paths)
        `-- config/          (env validation, DB config loaders)
```

A lint rule MUST forbid `src/app` from importing `src/shared/ai`, so the web/AI boundary is enforced by tooling.

## 8. Database Schema

All `id` fields are `String` (cuid). All timestamps are `DateTime` in UTC.

### User

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| email | String | unique, lowercased |
| createdAt | DateTime | created on first successful verification |
| lastLoginAt | DateTime? | |

### LoginToken

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| email | String | indexed; user may not exist yet |
| linkTokenHash | String | unique, SHA-256 of a 32-byte random token |
| otpHash | String | HMAC-SHA256 of the 6-digit code, keyed from APP_SECRET |
| attemptCount | Int | default 0, max 5 |
| expiresAt | DateTime | createdAt + 10 minutes |
| consumedAt | DateTime? | set atomically on use or when superseded |
| createdAt | DateTime | |

### UserSession

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| userId | String | FK User |
| tokenHash | String | unique |
| expiresAt | DateTime | 30 days |
| createdAt | DateTime | |

### Admin

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| email | String | unique, lowercased |
| passwordHash | String | argon2id |
| createdAt | DateTime | |
| lastLoginAt | DateTime? | |

### AdminSession

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| adminId | String | FK Admin |
| tokenHash | String | unique |
| expiresAt | DateTime | 8 hours |
| createdAt | DateTime | |

### AiProviderConfig

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| role | Enum `PRIMARY`, `FALLBACK` | unique; at most one row each |
| baseUrl | String | e.g. `https://api.openai.com/v1` |
| apiKeyEncrypted | String | AES-256-GCM |
| apiKeyMask | String | e.g. `sk-...4f2a` |
| transcriptionModel | String | |
| textModel | String | |
| textBaseUrl | String? | separate provider for the text model; null means `baseUrl` serves it |
| textApiKeyEncrypted | String? | AES-256-GCM; set together with `textBaseUrl` |
| textApiKeyMask | String? | |
| pricePerAudioMinuteUsd | Decimal? | for cost estimates |
| pricePer1mInputTokensUsd | Decimal? | for cost estimates |
| pricePer1mOutputTokensUsd | Decimal? | for cost estimates |
| updatedAt | DateTime | |

### EmailConfig

| Field | Type | Notes |
|---|---|---|
| id | String | PK, fixed value `default` (singleton) |
| apiKeyEncrypted | String | AES-256-GCM |
| apiKeyMask | String | e.g. `re_...9c1d` |
| senderName | String | |
| senderEmail | String | must belong to a domain verified in Resend |
| updatedAt | DateTime | |

### Job

A job is also the user-facing "note", so there is one id from upload to result.

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| userId | String | FK User; indexed with createdAt |
| title | String | original filename, replaced by a generated title after summary |
| originalFilename | String | display only, never used as a path |
| mimeType | String | |
| fileSizeBytes | Int | |
| filePath | String | `/data/uploads/{jobId}/original.{ext}` |
| audioDurationSec | Int? | set by worker with ffprobe |
| status | Enum `queued`, `processing`, `completed`, `failed` | indexed |
| stage | Enum? `transcription`, `summary`, `action_items`, `mind_map` | current or last stage |
| progress | Int | 0-100 |
| retryCount | Int | transient retries, max 3 |
| watchdogCount | Int | watchdog requeues, max 3 |
| runId | String? | fencing token for the current execution |
| heartbeatAt | DateTime? | updated every 60s while processing |
| providerUsed | Enum? `PRIMARY`, `FALLBACK`, `MIXED` | |
| stageProviders | Json? | per stage: role, base URL host, model |
| errorCode | String? | see section 11 |
| errorMessage | String? | sanitized, safe to show |
| createdAt | DateTime | |
| startedAt | DateTime? | first time processing began |
| finishedAt | DateTime? | completed or failed |
| updatedAt | DateTime | |

### JobResult

| Field | Type | Notes |
|---|---|---|
| jobId | String | PK, FK Job (1:1) |
| transcript | String? | written after transcription |
| summaryMarkdown | String? | written after summary |
| actionItemsExtractedAt | DateTime? | checkpoint, set even when zero items |
| mindMapMarkdown | String? | written after mind map |
| participants | String[] | names spoken as taking part; empty when none or for older notes |
| transcriptStarts | Int[] | start second of each transcript paragraph; empty for older notes |
| inputTokens | Int | default 0 |
| outputTokens | Int | default 0 |
| updatedAt | DateTime | |

### ActionItem

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| jobId | String | FK Job |
| position | Int | display order |
| text | String | |
| assignee | String? | only if the words tie a spoken name to the task; empty for "I will do it"; not diarization |
| dueText | String? | as spoken, not parsed |
| isDone | Boolean | default false |
| completedAt | DateTime? | |

### UsageEntry

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| jobId | String? | unique, FK Job; one charge per job at most; null after the note is deleted |
| userId | String | FK User; indexed with createdAt |
| providerUsed | Enum `PRIMARY`, `FALLBACK`, `MIXED` | |
| audioDurationSec | Int | |
| inputTokens | Int | |
| outputTokens | Int | |
| estimatedCostUsd | Decimal(12,6) | 0 when rates are unset |
| createdAt | DateTime | |

Created only in the same transaction that sets the job to `completed`; failed jobs never produce an entry.

### PlanGrant

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| userId | String | FK User |
| plan | Enum `PACK`, `PERSONAL`, `PRO` | |
| quotaSec, priceIdr | Int | copied from the catalogue at activation, so later price changes never alter old purchases |
| startsAt, expiresAt | DateTime | |
| cancelledAt | DateTime? | set by the admin; the row is kept |
| note | String? | admin only, for example a transfer reference |
| createdById | String? | FK Admin |
| createdAt | DateTime | |

### QuotaCharge

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| userId | String | FK User |
| usageEntryId | String | FK UsageEntry; one entry can be split over several sources |
| grantId | String? | FK PlanGrant; null for the free quota |
| freeMonth | String? | `YYYY-MM` in Asia/Jakarta when the free quota was used |
| seconds | Int | |
| createdAt | DateTime | |

Quota rules:

- The catalogue lives in `src/shared/billing/plans.ts`. Balances are summed from `QuotaCharge`; there is no stored counter.
- `web` measures the file with ffprobe before creating the job. Queued and processing jobs reserve their length, and a row lock on the user makes simultaneous uploads safe.
- The source that expires first is used first. The upload time decides which sources apply.
- Failed jobs use no quota. Deleting a note gives none back. Notes stay readable without quota.
- Usage from before the feature (2026-12-23) is not charged.

### SupportThread

| Field | Type | Notes |
|---|---|---|
| id | String | PK; sent to Telegram as `#rc_{id}` so a reply finds its conversation |
| userId | String | FK User, unique: one conversation per user |
| humanUntil | DateTime? | while in the future, the AI stays quiet; set 12 hours ahead by a hand-off or a team reply |
| readAt | DateTime? | for the unread badge |
| createdAt | DateTime | |

### SupportMessage

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| threadId | String | FK SupportThread |
| sender | Enum `USER`, `AI`, `TEAM` | |
| body | String | |
| externalId | String? | unique, `tg_{chat}_{message}`; a repeated delivery is stored once |
| createdAt | DateTime | |

### EmailLog

| Field | Type | Notes |
|---|---|---|
| id | String | PK |
| type | Enum `LOGIN`, `RESULT_SUCCESS`, `RESULT_FAILURE`, `TEST` | `LOGIN` covers magic link and OTP |
| toEmail | String | |
| status | Enum `PENDING`, `SENT`, `FAILED` | `SENT` means accepted by Resend |
| providerMessageId | String? | |
| errorMessage | String? | |
| userId | String? | FK User |
| jobId | String? | FK Job |
| dedupeKey | String? | unique, `{type}:{jobId}` for result emails |
| createdAt | DateTime | |

### Relations

```
User   1---N UserSession
User   1---N Job
User   1---N UsageEntry
User   1---N EmailLog
User   1---N PlanGrant
User   1---N QuotaCharge
User   1---0..1 SupportThread
SupportThread 1---N SupportMessage
PlanGrant  1---N QuotaCharge
UsageEntry 1---N QuotaCharge
Admin  1---N AdminSession
Job    1---1 JobResult
Job    1---N ActionItem
Job    1---0..1 UsageEntry
Job    1---N EmailLog
LoginToken, AiProviderConfig, EmailConfig: standalone
```

## 9. API Endpoints

Conventions:

- JSON in and out, except upload.
- Errors: `{ "error": { "code": "STRING", "message": "Human readable" } }`.
- Lists: `?cursor=&limit=` (default 25, max 100) returning `{ items, nextCursor }`.
- State-changing requests MUST carry an `Origin` equal to `APP_URL`, which blocks cross-site request forgery. The one exception is `/api/support/reply`, which uses no cookie and requires the shared secret.
- Another user's resource returns `404`, which avoids confirming it exists.

### Public

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/api/health` | none | - | `200 {ok}`; `503` if db or redis is down |
| GET | `/api/public/status` | none | - | `200 {emailReady, googleReady}` |
| GET | `/api/auth/google` | none | - | `302` to Google |
| GET | `/api/auth/google/callback` | none | `?code&state` | `302 /dashboard` + cookie; `302 /login?error=google_cancelled\|google_unverified\|google_failed` |
| POST | `/api/auth/request` | none | `{email}` | `200 {ok}`; `503 EMAIL_NOT_CONFIGURED`; `502 EMAIL_SEND_FAILED` |
| POST | `/api/auth/verify-otp` | none | `{email, code}` | `200 {user}` + cookie; `400 INVALID_CODE`; `410 CODE_EXPIRED` |
| POST | `/api/auth/verify-link` | none | `{token}` | `200 {user}` + cookie; `410 LINK_EXPIRED` |
| POST | `/api/admin/auth/login` | none | `{email, password}` | `200 {admin}` + cookie; `401 INVALID_CREDENTIALS` |

### User

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/api/auth/logout` | user | - | `204` |
| GET | `/api/me` | user | - | `200 {user, aiReady, maxUploadSize}` |
| POST | `/api/jobs` | user | `multipart/form-data`, field `file` | `202 {jobId}`; `503 AI_NOT_CONFIGURED`; `503 QUEUE_UNAVAILABLE`; `413 FILE_TOO_LARGE`; `415 UNSUPPORTED_FORMAT`; `402 QUOTA_EXCEEDED` with `neededSec`, `availableSec` |
| GET | `/api/billing` | user | - | `200 {free:{limitSec,usedSec,resetsAt}, reservedSec, availableSec, grants[], contact}` |
| GET | `/api/support` | user | - | `200 {enabled, messages:[{id,sender,body,createdAt}], human, unread}` |
| POST | `/api/support` | user | `{message}` (max 1000 characters) | `200` as above; `429 SUPPORT_LIMIT` after 20 messages in an hour; `502 SUPPORT_UNAVAILABLE` when not delivered (nothing is kept); `503 SUPPORT_UNAVAILABLE` when not configured |
| POST | `/api/support/read` | user | - | `204` |
| POST | `/api/support/reply` | header `X-Support-Secret` | `{threadId, message, externalId}` from n8n | `200 {ok}`; `401`; `404` |
| GET | `/api/jobs` | user | `?cursor&limit` | `200 {items:[{id,title,status,createdAt,audioDurationSec}], nextCursor}` |
| GET | `/api/jobs/:id` | user | - | `200 {job, result:{transcript,summaryMarkdown,mindMapMarkdown,participants[],transcriptStarts[]}, actionItems[]}` |
| DELETE | `/api/jobs/:id` | user | - | `204`; `409 NOTE_IN_PROGRESS` while queued or processing |
| GET | `/api/jobs/:id/status` | user | - | `200 {status, stage, progress, queuePosition, retryCount, errorCode, errorMessage}` |
| PATCH | `/api/jobs/:id/action-items/:itemId` | user | `{isDone}` | `200 {actionItem}` |

### Admin

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/api/admin/auth/logout` | admin | - | `204` |
| GET | `/api/admin/me` | admin | - | `200 {admin}` |
| GET | `/api/admin/config/ai` | admin | - | `200 {primary, fallback}` with `apiKeyMask`, never the key |
| PUT | `/api/admin/config/ai/:role` | admin | `{baseUrl, apiKey?, transcriptionModel, textModel, textBaseUrl?, textApiKey?, pricePerAudioMinuteUsd?, pricePer1mInputTokensUsd?, pricePer1mOutputTokensUsd?}` | `200 {config}` masked; `400 API_KEY_REQUIRED`, `400 TEXT_API_KEY_REQUIRED` |
| DELETE | `/api/admin/config/ai/fallback` | admin | - | `204` |
| POST | `/api/admin/config/ai/:role/models` | admin | `{baseUrl?, apiKey?, service?: main\|text}` | `202 {taskId}` |
| POST | `/api/admin/config/ai/:role/test` | admin | `{baseUrl?, apiKey?, transcriptionModel?, textModel?, textBaseUrl?, textApiKey?}` | `202 {taskId}` |
| GET | `/api/admin/tasks/:taskId` | admin | - | `200 {state: pending\|done\|error, result?, error?}` |
| GET | `/api/admin/config/email` | admin | - | `200 {apiKeyMask, senderName, senderEmail}` or `200 null` |
| PUT | `/api/admin/config/email` | admin | `{apiKey?, senderName, senderEmail}` | `200 {config}` masked; `400 API_KEY_REQUIRED` |
| POST | `/api/admin/config/email/test` | admin | `{to}` | `200 {status, providerMessageId}`; `502 EMAIL_SEND_FAILED`; `503 EMAIL_NOT_CONFIGURED` |
| GET | `/api/admin/jobs` | admin | `?status&cursor&limit` | `200 {items:[{id,status,stage,userEmail,audioDurationSec,processingTimeSec,providerUsed,retryCount,watchdogCount,errorCode,errorMessage,createdAt}], nextCursor}` |
| GET | `/api/admin/usage` | admin | `?from&to` (default: current month, UTC) | `200 {items:[{userId,userEmail,jobCount,audioMinutes,estimatedCostUsd}], totals}` |
| GET | `/api/admin/email-logs` | admin | `?type&status&cursor&limit` | `200 {items:[EmailLog], nextCursor}` |
| GET | `/api/admin/plans` | admin | `?cursor&limit` | `200 {items:[grant + userEmail, note], nextCursor}` |
| POST | `/api/admin/plans` | admin | `{email, plan, afterCurrent?, note?}` | `201 {grant}`; `404 USER_NOT_FOUND` |
| DELETE | `/api/admin/plans/:id` | admin | - | `204`; `404` when already cancelled |
| GET | `/api/admin/queue-health` | admin | - | `200 {waiting, active, delayed, failed}` |

`:role` is `primary` or `fallback`. Omitting `apiKey` keeps the stored key; if `baseUrl` differs from the stored value, `apiKey` is required so a stored key is never sent to a new host. `textBaseUrl` and `textApiKey` follow the same rule; saving without `textBaseUrl` removes the separate text provider.

`waiting`, `active`, and `delayed` come from BullMQ; `failed` counts `Job` rows with status `failed` so it survives queue cleanup.

## 10. Environment Variables

Environment variables are for bootstrap and connectivity only. AI and Resend settings MUST NOT be environment variables.

| Variable | Purpose | Used By | Example |
|---|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | web, worker, migrate | `postgresql://notetaker:CHANGE_ME@db:5432/notetaker` |
| `REDIS_URL` | BullMQ broker connection | web, worker | `redis://redis:6379` |
| `APP_SECRET` | Credential encryption and OTP HMAC; at least 32 random bytes | web, worker, migrate | output of `openssl rand -base64 48` |
| `APP_URL` | Public origin for magic links and Origin checks | web, worker | `https://notes.example.com` |
| `ADMIN_EMAIL` | First admin account | migrate | `admin@example.com` |
| `ADMIN_PASSWORD` | First admin password, min 12 characters | migrate | `CHANGE_ME_long_password` |
| `WORKER_CONCURRENCY` | Parallel pipeline jobs, default 2 | worker | `2` |
| `MAX_UPLOAD_SIZE` | Upload limit in bytes, default 104857600 | web | `104857600` |
| `PRIVACY_CONTACT_EMAIL` | Contact address shown publicly on `/privacy` and `/terms` | web | `privacy@example.com` |
| `BILLING_CONTACT` | Optional; WhatsApp number or email for buying plans; empty keeps sales closed | web | `6281200000000` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; both enable Google sign-in | web | from Google Cloud Console |
| `SUPPORT_WEBHOOK_URL`, `SUPPORT_SECRET` | Optional; both enable the help chat. The secret (at least 32 characters) is shared with n8n and used in both directions | web | `https://n8n.example.com/webhook/...`, output of `openssl rand -hex 32` |
| `POSTGRES_PASSWORD` | Initializes the database container; must match `DATABASE_URL` | db | `CHANGE_ME` |

`POSTGRES_PASSWORD` is required by the official postgres image and is not read by application code. `POSTGRES_USER` and `POSTGRES_DB` are fixed to `notetaker` in `docker-compose.yml`.

Each service validates its required variables at startup and exits with a named error if one is missing.

## 11. Processing Pipeline

### Upload

```
POST /api/jobs
  1. require user session
  2. AI primary configured?          no -> 503 AI_NOT_CONFIGURED (stop; nothing written)
  3. any quota left?                 no -> 402 QUOTA_EXCEEDED (stop; nothing written)
  4. stream file to /data/uploads/{jobId}/ ; abort when bytes > MAX_UPLOAD_SIZE
  5. check extension and magic bytes -> 415 and delete file on mismatch
  6. measure length with ffprobe; longer than the quota left -> 402 and delete file
  7. insert Job(status=queued), in the same transaction as the quota check
  8. add {jobId} to "pipeline"       fails -> delete job and file, 503 QUEUE_UNAVAILABLE
  9. return 202 {jobId}
```

| Format | Extensions | Accepted MIME types |
|---|---|---|
| MP3 / MPEG audio | `.mp3`, `.mpeg` | `audio/mpeg`, `audio/mp3` |
| M4A | `.m4a` | `audio/mp4`, `audio/x-m4a`, `audio/m4a` |
| WAV | `.wav` | `audio/wav`, `audio/x-wav`, `audio/wave` |

### Stages

| Order | Stage | Progress | Work | Output |
|---|---|---|---|---|
| 0 | prepare | 0-5 | Read config; ffprobe; convert to mono 16 kHz 32 kbps MP3; split into 10-minute chunks | `audioDurationSec`, chunks in `/data/work/{jobId}/` |
| 1 | `transcription` | 5-55 | Transcribe chunks in order; progress advances per chunk | `JobResult.transcript`, `transcriptStarts` |
| 2 | `summary` | 55-70 | Title plus executive summary (overview, key points, decisions); no task owners, because the transcript has no speaker labels | `Job.title`, `JobResult.summaryMarkdown`, `participants` |
| 3 | `action_items` | 70-85 | Extract JSON array of `{text, assignee?, dueText?}` | `ActionItem` rows |
| 4 | `mind_map` | 85-100 | Markdown heading and list hierarchy, max depth 4 | `JobResult.mindMapMarkdown` |

Pipeline rules:

- Each stage writes `stage` and `progress` to the database so the UI reflects real state.
- A stage whose output already exists is skipped on retry, which avoids paying for completed work twice.
- Whisper models are asked for timed segments (`verbose_json`), grouped into paragraphs of about 45 to 90 seconds. If the provider answers 400 the same part is requested once without timing.
- Transcripts over 48,000 characters are processed in sections and then merged, so they fit model context limits.
- Generated content uses the language spoken in the audio, independent of the UI language.
- Model JSON is schema-validated; one repair request is allowed, then the job fails with `INVALID_MODEL_OUTPUT`.
- Recordings longer than 4 hours fail with `AUDIO_TOO_LONG`, which bounds cost and processing time.
- Outputs are also written to `/data/outputs/{jobId}/` (`transcript.txt`, `summary.md`, `mindmap.md`); the database is the source of truth for reads.
- Work files are deleted when the job reaches a final state; original audio is kept.

### Status transitions

```
queued -> processing -> completed
   ^          |
   |          +-------> failed    (permanent error, retries exhausted, watchdog limit)
   +----------+
     transient retry (during backoff) or watchdog requeue
```

### Error classification

| Condition | Class | Fallback | Retry | `errorCode` |
|---|---|---|---|---|
| Timeout or network connection error | transient | yes | yes | `PROVIDER_TIMEOUT` |
| HTTP 429 | transient | yes | yes | `PROVIDER_RATE_LIMITED` |
| HTTP 5xx | transient | yes | yes | `PROVIDER_UNAVAILABLE` |
| HTTP 400 or any other 4xx (including 401, 403, 404) | permanent | no | no | `PROVIDER_REJECTED` |
| Invalid file or corrupt audio | permanent | no | no | `AUDIO_INVALID` |
| Recording too long | permanent | no | no | `AUDIO_TOO_LONG` |
| Unusable model output after repair | permanent | no | no | `INVALID_MODEL_OUTPUT` |
| Configuration missing or undecryptable | permanent | no | no | `CONFIG_INVALID` |
| Database, Redis, or disk I/O error | transient | no | yes | `INFRASTRUCTURE` |
| Watchdog limit exceeded | final | no | no | `STALLED` |

### Fallback

```
for each AI call:
  try PRIMARY
    ok               -> record PRIMARY
    permanent error  -> fail job
    transient error  -> FALLBACK configured?
                          no  -> attempt fails (retry policy)
                          yes -> try FALLBACK
                                   ok        -> record FALLBACK
                                   transient -> attempt fails (retry policy)
                                   permanent -> fail job
```

- Request timeouts: 300s per transcription chunk, 120s per text call.
- SDK built-in retries are disabled so that retry counts stay accurate.
- Each role may use a separate provider for text calls. Transcription calls then go only to the transcription hosts and text calls only to the text hosts, in the same primary-then-fallback order.
- `providerUsed` is `MIXED` when different calls in one job succeeded on different providers.

### Retry

- Maximum 3 retries (4 attempts total) with exponential backoff of 30s, 60s, 120s.
- Permanent errors throw BullMQ `UnrecoverableError` so no retry is scheduled.
- `retryCount` is persisted, so a watchdog requeue does not reset the retry budget.
- Every terminal failure (permanent, exhausted, or stalled) sets `failed` and sends one failure email.
- Every completion sends one success email.
- Email failure is logged and never changes job status.

### Watchdog

Runs every 5 minutes in `worker`.

| Check | Action |
|---|---|
| `processing` and `heartbeatAt` older than 30 minutes, `watchdogCount < 3` | Increment `watchdogCount`, clear `runId`, set `queued`, re-add to queue |
| `processing` and `heartbeatAt` older than 30 minutes, `watchdogCount = 3` | Set `failed` with `STALLED`, send failure email |
| `queued` for over 5 minutes with no waiting, delayed, or active BullMQ job | Re-add to queue (covers lost queue entries) |

- Every database write by a processor is conditional on `runId`, so a stale execution cannot overwrite a newer one.
- BullMQ `maxStalledCount` is 0, which makes the watchdog the single recovery authority.
- On `SIGTERM`, `worker` returns in-flight jobs to `queued` without consuming a retry, so redeploys do not strand jobs.

### Frontend polling

- Poll `/api/jobs/:id/status` every 4 seconds while status is `queued` or `processing`; stop on a final state.
- Show the current stage name and progress; show `queuePosition` (1-based) only when it is not null.
- When `queued` with `retryCount > 0`, show "Retrying shortly".

### Admin tasks

| Task | Worker behavior |
|---|---|
| Fetch models | `GET {baseUrl}/models`, return model ids; the UI also allows typing a model name manually because some providers lack this endpoint |
| Test connection | Run a minimal text completion and transcribe a bundled 1-second audio sample; report each result separately |

Results are kept as the BullMQ return value for 10 minutes; tasks time out after 60 seconds and are not retried.

## 12. Security Considerations

### Credential encryption

- AI and Resend API keys MUST be stored encrypted and never in plaintext.
- Algorithm: AES-256-GCM with a random 12-byte IV per value; the key is derived from `APP_SECRET` with HKDF-SHA256.
- Stored format: `v1:{iv}:{authTag}:{ciphertext}` (base64), so the scheme can be versioned.
- Decryption failure (for example a mismatched `APP_SECRET`) produces an explicit configuration error, not a 500 or a silent empty value.
- Unsaved keys placed in `admin-tasks` payloads MUST be encrypted, so plaintext never reaches Redis.

### Masking

- `GET` configuration endpoints return only the mask (first 3 characters, `...`, last 4).
- Plaintext keys MUST NOT be sent to the client, written to logs, or included in error messages.
- The admin form shows the mask as placeholder text; an empty field means "keep existing key".

### Authentication and sessions

| Item | End user | Admin |
|---|---|---|
| Cookie | `an_user` | `an_admin` |
| Flags | `HttpOnly`, `Secure`, `SameSite=Lax` | `HttpOnly`, `Secure`, `SameSite=Strict` |
| Lifetime | 30 days | 8 hours |
| Storage | `UserSession`, token hashed | `AdminSession`, token hashed |
| Revocation | logout deletes row | logout deletes row |

- Login tokens are single use, expire after 10 minutes, and are consumed atomically; a new request invalidates earlier ones.
- The magic link is `{APP_URL}/auth/verify#token=...` and requires a button click, so email scanners cannot consume it and the token stays out of server logs.
- Google sign-in uses the authorization code flow with PKCE, state and nonce. Only verified Gmail and Google Workspace addresses are accepted, because Google does not vouch for current ownership of other addresses.
- A 60-second resend cooldown applies per email address.
- `/api/auth/request` responds identically for new and existing addresses, which prevents account enumeration.
- Admin passwords are hashed with argon2id.
- Admin login never depends on email delivery, because Resend is unconfigured on a fresh deploy.
- Every Route Handler verifies its own session; middleware alone is not an authorization boundary.

### Help chat

- `web` calls one n8n webhook with the message, the last 10 chat messages, the email address and the plan. Recordings, transcripts and notes MUST NOT be sent.
- The email address goes to n8n and Telegram only, never to the AI model.
- Messages are shown as plain text; nothing in them is rendered as HTML or Markdown.
- The n8n workflows are `RecordCraft: Jawab chat bantuan` and `RecordCraft: Kirim balasan Telegram ke dasbor`. The second accepts only the operator's own Telegram id. If the AI fails, the message goes to the team instead.

### Search engines

- Every page is `noindex` by default; only the landing, pricing, article, privacy and terms pages opt in. A new private page therefore stays out of search results without extra work.
- `/sitemap.xml` lists the public pages. `/robots.txt` blocks only `/api/`, because crawlers must be able to read the `noindex` tag of private pages.
- Middleware runs on `/id` only, to set the page language.

### Input and output safety

- Upload paths are built from server-generated ids only, which prevents path traversal.
- ffmpeg is invoked with an argument array, never through a shell.
- Raw HTML MUST be disabled or escaped in both Markdown rendering and Markmap, because model output derived from audio is untrusted.
- Containers run as a non-root user.
- Only `web` is reachable from the internet.

## 13. Deployment & Migration Strategy

### Target

- VPS with Dokploy, project type **Docker Compose** (not Application).
- Built from the GitHub repository; auto-redeploy on push to `main`.
- Custom domain with Let's Encrypt SSL, mapped only to `web` port 3000.
- No service publishes a host port.

### Dockerfile stages

| Stage | Contents |
|---|---|
| `deps` | Install all dependencies from the lockfile |
| `build` | `prisma generate`, `next build`, bundle `worker` and `seed` into `dist/` |
| `runner` | Node LTS slim, ffmpeg, production dependencies (including Prisma CLI), `.next`, `public`, `dist`, `prisma/`; non-root; `/data` owned by the app user |

### Compose

```yaml
x-app: &app
  image: recordcraft:latest
  environment: &app-env
    DATABASE_URL: ${DATABASE_URL}
    APP_SECRET: ${APP_SECRET}

services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: notetaker
      POSTGRES_DB: notetaker
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U notetaker -d notetaker"]
      interval: 5s
      timeout: 5s
      retries: 20

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes", "--maxmemory-policy", "noeviction"]
    volumes: ["redisdata:/data"]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 20

  migrate:
    <<: *app
    build: .
    restart: "no"
    command: ["sh", "-c", "npx prisma migrate deploy && node dist/seed.js"]
    environment:
      <<: *app-env
      ADMIN_EMAIL: ${ADMIN_EMAIL}
      ADMIN_PASSWORD: ${ADMIN_PASSWORD}
    depends_on:
      db: { condition: service_healthy }

  web:
    <<: *app
    pull_policy: never
    restart: unless-stopped
    command: ["npx", "next", "start", "-p", "3000"]
    environment:
      <<: *app-env
      REDIS_URL: ${REDIS_URL}
      APP_URL: ${APP_URL}
      MAX_UPLOAD_SIZE: ${MAX_UPLOAD_SIZE:-104857600}
      PRIVACY_CONTACT_EMAIL: ${PRIVACY_CONTACT_EMAIL:-}
      BILLING_CONTACT: ${BILLING_CONTACT:-}
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
    expose: ["3000"]
    volumes: ["appdata:/data"]
    networks: [default, dokploy-network]
    depends_on:
      migrate: { condition: service_completed_successfully }
      redis: { condition: service_healthy }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 5s
      retries: 5

  worker:
    <<: *app
    pull_policy: never
    restart: unless-stopped
    command: ["node", "dist/worker.js"]
    stop_grace_period: 60s
    environment:
      <<: *app-env
      REDIS_URL: ${REDIS_URL}
      APP_URL: ${APP_URL}
      WORKER_CONCURRENCY: ${WORKER_CONCURRENCY:-2}
    volumes: ["appdata:/data"]
    depends_on:
      migrate: { condition: service_completed_successfully }
      redis: { condition: service_healthy }

volumes:
  pgdata:
  redisdata:
  appdata:

networks:
  dokploy-network:
    external: true
```

Only `migrate` declares `build`, so the shared image is built once.

### Startup order

```
db (healthy) -> migrate (exit 0) -> web, worker
redis (healthy) ----------------------^
```

- `web` and `worker` MUST NOT run migrations in their entrypoints, so there is exactly one migration runner.

### Redeploy flow

A plain `docker compose up -d` can replace the running `web` and `worker` containers before `migrate` has finished, so the deploy command MUST gate the swap on a successful migration:

```
docker compose build
  && docker compose run --rm migrate      # non-zero exit stops here; old containers keep serving
  && docker compose up -d --remove-orphans
```

- Configure this as the custom deploy command in Dokploy, keeping the project name and compose file flags that Dokploy uses.
- Verify the custom command on the first deployment with the failed-migration test in section 15, because command handling can differ between Dokploy versions.
- `up -d` runs `migrate` again, which is safe because both migration and seed are idempotent.

### Migration rules

- Use `prisma migrate deploy`; `prisma db push` MUST NOT be used in any deployment.
- `prisma/migrations/` is committed to the repository.
- `migrate` waits for `db` to be healthy, runs migrations then the seed, and exits.
- A failed migration or seed exits non-zero, so new `web` and `worker` containers do not start.
- Migrations MUST be additive only (new tables or nullable columns), so the previous app version keeps working against the new schema.
- Destructive changes require a documented manual procedure and are never automated.
- A partially applied migration is resolved manually with `prisma migrate resolve` before the next deploy.

### Seed

- Upsert the admin by `ADMIN_EMAIL` with an empty `update` clause, so an existing password is never overwritten.
- If the admin does not exist and `ADMIN_PASSWORD` is missing or shorter than 12 characters, exit non-zero.
- The seed creates no AI or email configuration.

### Reverse proxy limits

| Concern | Setting | Reason |
|---|---|---|
| Request read timeout | Set Traefik `entryPoints.websecure.transport.respondingTimeouts.readTimeout` to `300s` | Recent Traefik versions default to 60s, which cuts off slow uploads. |
| Node request timeout | Keep the 300s default | A 100 MB upload needs about 2.8 Mbps to finish in time. |
| Body size | Do not add a Traefik buffering limit below `MAX_UPLOAD_SIZE` + 1 MB | Multipart framing adds overhead. |
| Next.js body handling | Exclude `/api/jobs` from middleware and stream the multipart body to disk | Buffering large bodies truncates them or exhausts memory. |
| CDN in front | Check the CDN upload cap before raising `MAX_UPLOAD_SIZE` | Some plans cap request bodies at 100 MB. |

### Fresh deploy checklist

1. Set all environment variables in Dokploy and point DNS to the VPS.
2. Set the proxy timeout, then deploy.
3. Log in at `/admin/login` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. Configure Resend and send a test email.
5. Configure the primary AI provider, test it, and save; optionally add the fallback.
6. Register as an end user and upload a short file.

## 14. Known Limitations

- The local volume binds `web` and `worker` to one host, so the system cannot scale horizontally.
- There is no external object storage; losing the volume loses all audio and output files.
- There is no rate limiting beyond OTP attempt caps, the resend cooldown and the help chat limit, so login, admin login, and upload can be abused.
- There is no retention policy; audio and records accumulate until the disk is full.
- Daily backups of PostgreSQL and the volume are kept only on the VPS itself, so losing the server loses both the data and its backups.
- Users cannot delete their account, or a note that is still queued or processing. Deleted notes remain in backups until those rotate out.
- Rotating `APP_SECRET` makes stored API keys unreadable; the admin must re-enter them.
- Changing `ADMIN_EMAIL` creates an additional admin and does not remove the old one.
- There is no admin password change or reset UI.
- Email status reflects acceptance by Resend, not inbox delivery.
- Cost figures are estimates from admin-entered rates and exclude spend on failed or retried calls.
- A team reply in the help chat is shown only inside the dashboard; no email tells the user about it.
- The facts the help assistant knows live in the n8n prompt and must be updated by hand when a feature or limit changes.
- Transcript chunk boundaries can split a word.
- A task someone takes on by saying "I" has no assignee, because the transcript does not show who is speaking.
- A successful redeploy makes the site answer 404 for about 15 to 20 seconds while containers are swapped (measured on 2026-12-25).

## 15. Acceptance Criteria

Ticked items were verified on 2026-12-25 against commit `1366471` in a local Docker stack with simulated AI and Resend servers. The 100 MB upload was also confirmed by the user on the live site the same day (103.7 MB WAV, 3 minutes, real AI provider). The failed-migration test was run through Dokploy the same day: the deploy stopped at the migration, the running containers were not replaced, and all 175 health checks during it returned 200. Its record stays in `_prisma_migrations` as rolled back (`20261225120000_deliberate_failure_test`).

### Authentication

- [x] A new email receives one message containing both a magic link and a 6-digit code, and either one signs in.
- [x] A used or expired link or code is rejected; a sixth OTP attempt fails even with the correct code.
- [x] With Resend and Google unconfigured, `/login` shows "service not ready" and no request returns 500.
- [x] A user session cannot access admin endpoints, and an admin session cannot access user endpoints.

### Upload

- [x] mp3, m4a, wav, and mpeg files are accepted and return `202 {jobId}` without waiting for processing.
- [x] Oversized and unsupported files are rejected with a clear message and leave no file or job.
- [x] With AI unconfigured, upload returns `AI_NOT_CONFIGURED`, and no `Job` row or queue entry exists.
- [x] A 100 MB file uploads successfully through the production proxy.

### Pipeline

- [x] A valid recording reaches `completed` with all four outputs.
- [x] A 90-minute recording completes through chunking.
- [x] A primary 429, 5xx, or timeout is served by the fallback, and the job records it.
- [x] A 400 response or corrupt file fails immediately with `retryCount = 0` and no fallback call.
- [x] Persistent transient errors produce exactly 3 retries, then `failed` and one failure email.
- [x] Killing `worker` mid-job leads to requeue by the watchdog; the fourth stall marks the job `failed`.
- [x] No more than `WORKER_CONCURRENCY` pipeline jobs are active at once.

### Progress and results

- [x] The status view polls every 4 seconds, shows the current stage, and stops on a final state.
- [x] Transcript, Summary, Mind Map, and Action Items all render for a completed job.
- [x] The mind map supports zoom, pan, collapse, and fit.
- [x] Checked action items remain checked after reload.
- [x] HTML in model output is displayed inert and never executed.

### History

- [x] The sidebar lists only the signed-in user's notes, newest first, with status.
- [x] Requesting another user's job id returns 404.

### Admin

- [x] The seeded admin can log in on a fresh deploy with no Resend configuration.
- [x] Saved API keys are ciphertext in the database and masked in every API response.
- [x] "Fetch models" and "Test connection" work with `web` making no outbound AI request.
- [x] "Send test email" delivers to the entered address and appears in the email log.
- [x] Configuration changes apply to the next job without any restart.
- [x] The job list shows status, user, audio duration, processing time, provider, retry count, and error.
- [x] Usage totals match completed jobs per user per period, and failed jobs add nothing.
- [x] Queue health shows waiting, active, and failed counts.

### Plans and quota

- [x] An upload longer than the remaining quota returns `QUOTA_EXCEEDED` and leaves no file or job.
- [x] A completed job is charged exactly once; a failed job is not charged.
- [x] Two simultaneous uploads cannot use the same remaining time.
- [x] An activated plan is usable immediately, and a cancelled plan stops immediately.

### Deployment and migration

- [x] `docker compose up` on an empty host brings up `db`, `redis`, `migrate` (exit 0), `web`, and `worker`.
- [x] `web`, `worker`, and `migrate` use the same image and differ in `command`.
- [x] Running the seed twice creates no duplicate and does not change the admin password.
- [x] A deliberately failing migration pushed to `main` stops the deploy while the previous version keeps serving.
- [x] Only `web` is reachable from the public internet.
- [x] `prisma/migrations/` is committed and `prisma db push` appears in no script.

## 16. Future Work (v2)

| Item | Notes |
|---|---|
| Payment gateway | Mayar checkout that creates a `PlanGrant` automatically; receipts, reminders, terms and refund pages. |
| Speaker diarization | Adds speaker labels to the transcript and assignees to action items. |
| Object storage | Replaces the local volume and removes the single-host constraint. |
| Export | PDF for summary, transcript, and action items. |
| Team workspace | Sharing, membership, and permissions. |
| Retention cleanup | Scheduled deletion of old audio, work files, expired tokens, and sessions. |
| Rate limiting | Redis-backed limits for auth and upload. |
| Note and account management | Rename notes; delete account. |

## 17. Deployment Status & Next Steps

Last updated: 2026-12-25. This section is a working note, not part of the binding contract.

### Current state: full version deployed, email and AI provider working

- `https://recordcraft.biz.id` runs the full stack on a VPS bought through SumoPod (Tencent Cloud, Jakarta, Ubuntu 24.04, 2 vCPU, 4 GB RAM). `www` redirects to the root domain. Certificates come from Let's Encrypt through Traefik.
- Dokploy project `RecordCraft`, compose service `app`, builds branch `main` of the public GitHub repository. The custom deploy command gates the swap on a successful migration (section 13).
- The provider firewall allows only TCP 22, 80 and 443. The Dokploy dashboard (port 3000) is reachable only through an SSH tunnel.
- Traefik `readTimeout` is 300s. The `www` redirect lives in `/etc/dokploy/traefik/dynamic/recordcraft-www.yml` on the VPS.
- `WORKER_CONCURRENCY` is 1 instead of the default 2 because of the 4 GB RAM.
- DNS is managed in the GRIV Cloud cPanel Zone Editor. The root A record points to the VPS; `mail` and the MX record stay on the cPanel server (`82.197.71.33`).
- Resend is configured. The sender domain `recordcraft.biz.id` is verified (region Tokyo) through three records in the cPanel zone: `resend._domainkey` (TXT), `rsend` and `send` (CNAME). The test email was received on 2026-12-22.
- Backups: `/usr/local/sbin/recordcraft-backup` runs daily at 02:30 (UTC+8) through `recordcraft-backup.timer` and keeps the newest 7 in `/var/backups/recordcraft`. Each holds `db.dump` (`pg_restore` format) and `data/` (uploads and outputs). The encryption key is not included.
- The old static demo files are still in the cPanel `public_html` but are no longer served on the domain. Pointing the root A record back to `82.197.71.33` restores the demo.

### Remaining steps

- [x] Configure Resend in `/admin/settings` and send a test email.
- [x] Configure the primary AI provider (Groq), test it and save.
- [x] Sign in as a user and process a short recording end to end (458 s of audio, 2026-12-22).
- [x] Verify the acceptance criteria in section 15; all passed on 2026-12-25.
- [ ] Set up automatic redeploy on push (a webhook or the GitHub app); the plain Git source does not trigger by itself.
- [x] Set up daily backups for PostgreSQL and the `appdata` volume on the VPS; restore of both tested on 2026-12-23.
- [ ] Copy the backups to a location outside the VPS.

Secrets MUST NOT be written in this file; they belong in Dokploy or the admin UI.

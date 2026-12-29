# RecordCraft

Upload a meeting recording and get a transcript, an executive summary, an interactive mind map and a
checkable list of action items. Sign-in is passwordless (magic link or 6-digit code), processing runs
in a background worker, and the admin configures the AI and email providers at runtime.

The product contract is [prd.md](prd.md). Where this README and the PRD disagree, the PRD wins.

| Piece | Technology |
|---|---|
| Web (UI + API) | Next.js App Router, TypeScript (strict), Tailwind CSS, Route Handlers |
| Worker | Node.js + BullMQ (transcription, summary, action items, mind map, watchdog) |
| Data | PostgreSQL (Prisma, committed migrations), Redis (queue), local volume `/data` (audio) |
| External | Resend (email), any OpenAI-compatible API (AI), ffmpeg (audio) |
| Deploy | One Docker image, Docker Compose, Dokploy |

```
Internet -> Traefik -> web:3000 --+--> db (Postgres)
                                  +--> redis <-- worker --> AI provider, Resend
                       /data volume shared by web and worker
migrate (one-shot): prisma migrate deploy && seed, then exits
```

`web` never calls an AI provider (ESLint enforces that `src/app` cannot import `src/shared/ai`).
"Test connection" and "Fetch models" are queued and run by `worker`.

---

## Deploy to Dokploy

Everything below follows PRD §13. You need a VPS with Dokploy, a domain pointing at it, and this
repository on GitHub.

### 1. Prepare the secrets

Generate them on your own machine and keep them in a password manager:

```bash
openssl rand -base64 48     # APP_SECRET
openssl rand -hex 24        # POSTGRES_PASSWORD (hex keeps it URL-safe)
openssl rand -hex 16        # ADMIN_PASSWORD (must be at least 12 characters)
```

### 2. Create the project in Dokploy

1. **Create Service → Compose** (not *Application*).
2. **Provider: GitHub**, choose this repository, branch `main`, compose path `./docker-compose.yml`.
   (Dokploy must be connected to GitHub: Settings → Git → GitHub app. Enable *Autodeploy* so every
   push to `main` redeploys.)
3. **Environment** tab: paste the values from [.env.example](.env.example) and fill them in:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `postgresql://notetaker:<POSTGRES_PASSWORD>@db:5432/notetaker` |
| `POSTGRES_PASSWORD` | the same password as inside `DATABASE_URL` |
| `REDIS_URL` | `redis://redis:6379` |
| `APP_SECRET` | the `openssl rand -base64 48` output (same in every service, never rotate casually) |
| `APP_URL` | `https://notes.yourdomain.com`: exact public origin, https, no trailing slash |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | the first admin account |
| `WORKER_CONCURRENCY` | optional, default `2` |
| `MAX_UPLOAD_SIZE` | optional, default `104857600` (100 MB) |
| `PRIVACY_CONTACT_EMAIL` | contact address shown publicly on `/privacy` |
| `BILLING_CONTACT` | optional; WhatsApp number or email for buying plans, shown on `/billing`; empty keeps sales closed |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional; both enable "Continue with Google". Create a *Web application* OAuth client in Google Cloud Console with the redirect URI `<APP_URL>/api/auth/google/callback` |

   Do **not** set `NEXT_PUBLIC_MOCK_API` or `DATA_DIR`. AI and Resend settings are *not* environment
   variables: you enter them in the admin UI after the first deploy.

4. **Domains** tab: add your domain, service `web`, port `3000`, HTTPS with Let's Encrypt. Do not map
   any other service. No service publishes a host port.

### 3. Raise the proxy upload timeout

Recent Traefik versions cut requests off after 60 s, which breaks slow uploads. On the VPS edit
`/etc/dokploy/traefik/traefik.yml` and set, under the `websecure` entry point:

```yaml
entryPoints:
  websecure:
    transport:
      respondingTimeouts:
        readTimeout: 300s
```

Then restart Traefik (`docker restart dokploy-traefik`). Do not add a Traefik body-size limit below
`MAX_UPLOAD_SIZE` + 1 MB. If a CDN sits in front, check its request-body cap first.

### 4. Set the deploy command

A plain `docker compose up -d` can swap the running containers before the migration has finished. In
the compose service's **Advanced → Command**, gate the swap on a successful migration. Keep the
project name and file flags that Dokploy uses (its default command shows them); `<appName>` is the
service's *App Name*:

```bash
docker compose -p <appName> -f ./docker-compose.yml build \
  && docker compose -p <appName> -f ./docker-compose.yml run --rm migrate \
  && docker compose -p <appName> -f ./docker-compose.yml up -d --remove-orphans
```

If `migrate` exits non-zero the chain stops and the old `web` and `worker` keep serving.
`up -d` runs `migrate` once more, which is safe because the migration and the seed are idempotent.

### 5. Deploy, then verify

Click **Deploy**. The first build takes a few minutes. Then:

1. `https://<domain>/api/health` returns `{"ok":true}`.
2. Open `/admin/login` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. **Settings → Resend**: API key, sender name, sender email (a domain verified in Resend), **Save**,
   then **Send test email**. Until this is done, `/login` shows "Sign-in isn't available yet".
4. **Settings → AI provider (primary)**: see [AI provider requirements](#ai-provider-requirements).
   Enter base URL and key, **Fetch models**, pick the models, **Test connection**, **Save**. Optionally
   add a fallback. Until a primary is saved, uploads are refused with a clear message.
5. Sign in as a user at `/login` and upload a short recording.

On the first deployment also run the failed-migration test from PRD §15: push a migration that
fails, and confirm the deploy stops while the previous version keeps serving. Command handling can
differ between Dokploy versions. To recover afterwards:

```bash
docker compose -p <appName> -f ./docker-compose.yml run --rm migrate \
  npx prisma migrate resolve --rolled-back <migration_folder_name>
```

### AI provider requirements

Any OpenAI-compatible API works. These two endpoints are needed:

- `POST {baseUrl}/chat/completions` for the summary, action items and mind map
- `POST {baseUrl}/audio/transcriptions` for the transcript

One provider can serve both. If your text provider doesn't transcribe audio, tick **Use a different
provider for the text model** in the admin settings and enter its base URL and API key there.

The base URL normally ends in `/v1`, for example `https://api.openai.com/v1` (models such as
`whisper-1` for transcription and `gpt-4o-mini` for text). Use **Fetch models** to see what a
provider offers. **Test connection** checks text and transcription separately, so a gateway that
only does chat (no transcription endpoint) shows up immediately instead of failing uploads later.
HTTP 4xx answers (including 401 and 404) are treated as permanent and are never sent to the fallback.

Optional price rates on each provider drive the cost estimates in **Usage**.

---

## Operations

| Task | How |
|---|---|
| Redeploy | Push to `main` (autodeploy) or click Deploy. Brief downtime is expected. |
| Stop a running job safely | Redeploys send `SIGTERM`; the worker puts in-flight jobs back in the queue without using a retry. |
| Back up | There is no automatic backup. Dump Postgres (`docker compose exec db pg_dump -U notetaker notetaker > backup.sql`) and archive the `appdata` volume (audio and outputs). |
| Rotate `APP_SECRET` | Stored API keys become unreadable. Change it, redeploy, then re-enter the AI and Resend keys. |
| Change the admin password | There is no UI. Changing `ADMIN_PASSWORD` has no effect on an existing admin; changing `ADMIN_EMAIL` creates an additional admin. |
| Disk | Audio, work files and records are never cleaned up automatically (PRD §14). Watch the volume size. |

Known limitations (single host, no rate limiting, no retention, no backups, no note deletion) are
listed in PRD §14.

---

## Develop locally

### UI only, no backend

```bash
npm install
npm run dev:mock     # in-browser mock API; state in localStorage
```

Mock mode: any email, code `123456`; admin `admin@example.com` + any password of 12+ characters.
A filename containing `corrupt`, `retry` or `empty` triggers the failed, retrying and
no-action-items states. Mock mode is on whenever `NEXT_PUBLIC_MOCK_API=1` is set (for example in
`.env.local`), so remove it to talk to a real backend.

### Full stack with Docker

```bash
cp .env.example .env.docker      # set APP_URL=http://localhost:3300 and real secrets
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.local.yml up -d --build
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.local.yml down   # stop, keep data
```

[docker-compose.local.yml](docker-compose.local.yml) only adds `127.0.0.1:3300` and a local network;
Dokploy never uses it. Open http://localhost:3300 in Chrome or Firefox (Safari rejects `Secure`
cookies over plain HTTP).

### Full stack without Docker

Needs PostgreSQL, Redis and `ffmpeg`/`ffprobe` on `PATH`. Copy `.env.example` to `.env`, set the
variables plus `DATA_DIR=<absolute folder>` (development only; deployments use `/data`), then:

```bash
npx prisma migrate deploy
node --env-file=.env --import tsx prisma/seed.ts
npm run dev             # web
npm run dev:worker      # worker, in a second terminal
```

### Checks

```bash
npm run typecheck && npm run lint && npm test
```

Migrations are additive only and applied with `prisma migrate deploy`; never use `prisma db push`.

---

## Repository layout

```
Dockerfile                one image for web, worker and migrate (stages: deps, build, runner)
docker-compose.yml        production stack (PRD §13)
docker-compose.local.yml  local trial override
prisma/                   schema.prisma, committed migrations, seed.ts
src/app/                  pages and Route Handlers (api/_lib: web-only helpers)
src/components/, src/lib/ UI and the browser API client (+ mock)
src/worker/               pipeline, watchdog, admin tasks (bundled to dist/worker.js)
src/shared/               db, crypto, ai (worker only), email, queue, storage, config, contracts
tests/                    unit tests (node:test via tsx)
```

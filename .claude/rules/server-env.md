---
paths:
  - 'apps/server/src/env.ts'
  - 'apps/server/src/env/**'
  - 'apps/server/src/test/setup.ts'
  - 'apps/server/.env*'
  - 'apps/server/nodemon.json'
---

# Environment Variables

`apps/server/.env` is loaded by package scripts, never by code: `dev`, `start` and the `@nebula-chat/db`
`db:*` scripts wrap their command in `dotenvx run -f <file> --ignore=MISSING_ENV_FILE --`. A variable already set by
the shell, CI or Render wins over the file, and a missing file is silent. `test` and `generate:openapi` deliberately
read no `.env`, so a test run behaves the same on a developer machine as in CI. A new script that needs the file must
be wrapped the same way. See [ADR-0019](../../docs/adr/0019-dotenvx-loads-env-files-in-package-scripts.md).

| Variable                           | Purpose                                                                                                                                                                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WORKER_URL`                       | The worker's public URL; the server pings its `/health` on every enqueue to wake it (default `http://localhost:3001`)                                                                                                               |
| `STREAM_CANCEL_TTL_SECONDS`        | How long a stop request waits for the worker to see it (default `900`)                                                                                                                                                              |
| `RUN_JOB_ATTEMPTS`                 | Tries BullMQ gives a Run job; a retry resumes the Run from its checkpoint (default `3`)                                                                                                                                             |
| `RUN_JOB_BACKOFF_MS`               | Base of the exponential backoff between a Run job's tries (default `5000`)                                                                                                                                                          |
| `MAX_EVENT_LOOP_DELAY_MS`          | Mean event loop delay over which requests get `503 FST_UNDER_PRESSURE`; `/health` is never shed, nor is a request in the first 2 s whose only sample is the boot itself, and the shed line logs the measured delay (default `1000`) |
| `DATABASE_URL`                     | PostgreSQL connection string                                                                                                                                                                                                        |
| `REDIS_URL`                        | Redis connection (e.g. `redis://localhost:6380`)                                                                                                                                                                                    |
| `CLIENT_URL`                       | Frontend origin for CORS (e.g. `http://localhost:5173`); must be the same site as the API                                                                                                                                           |
| `SERVER_URL`                       | Backend public URL, allowed as a CORS origin alongside `CLIENT_URL` only while `API_DOCS_ENABLED` is on (Swagger UI)                                                                                                                |
| `NODE_ENV`                         | `development`, `test` or `production`. Unset boots only locally: with `RENDER` set or a non-localhost `BETTER_AUTH_URL` it fails                                                                                                    |
| `API_DOCS_ENABLED`                 | Swagger UI (`/docs`), `/openapi.json` and `/api/auth/reference`. Default on in development and test, off in production                                                                                                              |
| `BETTER_AUTH_SECRET`               | better-auth secret — signs sessions and the session cookie cache (required, 32+ characters)                                                                                                                                         |
| `BETTER_AUTH_URL`                  | App base URL for better-auth cookies/redirects (required, e.g. `http://localhost:3000`; https when `NODE_ENV=production`)                                                                                                           |
| `RESEND_API_KEY`                   | Resend API key for the verification and password-reset emails (required; ADR-0021)                                                                                                                                                  |
| `EMAIL_FROM`                       | Sender for those emails — `address` or `Name <address>` on a Resend-verified domain (required)                                                                                                                                      |
| `GUEST_MESSAGE_ALLOWANCE`          | Guest `user`-message cap before registration is required (int, 0 or more, default `10`; ADR-0010)                                                                                                                                   |
| `SPEND_ALLOWANCE_USD`              | Monthly Spend allowance of a verified non-Admin user, in USD of estimated Model call cost (default `1`; ADR-0037)                                                                                                                   |
| `OWN_KEY_PUBLIC_KEY`               | The worker's 4096-bit RSA public key (PEM, `\n` for line breaks) a User's Own key is encrypted to. Set with `OWN_KEY_VERSION`, or neither: Own keys are off (ADR-0037)                                                              |
| `OWN_KEY_VERSION`                  | Version of that key, stored beside each ciphertext; the worker holds the matching `OWN_KEY_PRIVATE_KEY_V<n>` ([runbook](../../docs/own-key-rotation.md))                                                                            |
| `GOOGLE_CLIENT_ID`                 | Google OAuth client id for social sign-in. Set with `GOOGLE_CLIENT_SECRET`, or leave both unset to turn Google off                                                                                                                  |
| `GOOGLE_CLIENT_SECRET`             | Google OAuth client secret (paired with `GOOGLE_CLIENT_ID`; only one of the two set fails boot)                                                                                                                                     |
| `GITHUB_CLIENT_ID`                 | GitHub OAuth app client id for social sign-in. Set with `GITHUB_CLIENT_SECRET`, or leave both unset to turn GitHub off                                                                                                              |
| `GITHUB_CLIENT_SECRET`             | GitHub OAuth app client secret (paired with `GITHUB_CLIENT_ID`; only one of the two set fails boot)                                                                                                                                 |
| `PORT`                             | Port to listen on (default `3000`)                                                                                                                                                                                                  |
| `LOG_LEVEL`                        | Log verbosity (default `info`; set to `debug`/`warn` etc. in prod)                                                                                                                                                                  |
| `LOG_LEVEL_OVERRIDES`              | Per-component levels, comma-separated `component=level` (e.g. `redis=debug,auth=warn`); unknown level fails boot                                                                                                                    |
| `OTEL_EXPORTER_OTLP_ENDPOINT`      | OTLP collector URL. Unset = spans are not exported (the tracer still runs, so lines keep their `trace_id`)                                                                                                                          |
| `OTEL_LOGS_EXPORTER`               | `otlp` also exports every log line over OTLP (to Loki), given an endpoint. Unset/`none` = stdout only (ADR-0023)                                                                                                                    |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | Logs-only OTLP URL, used as is (`…/v1/logs`); unset = logs go to `OTEL_EXPORTER_OTLP_ENDPOINT` + `/v1/logs`                                                                                                                         |
| `OTEL_LOG_LEVEL`                   | Verbosity of the OTel SDK's own diagnostics (default `error`; `none`/`warn`/`info`/`debug`/`verbose`/`all`)                                                                                                                         |
| `OPERATOR_TOKEN`                   | Shared operator secret (32+ chars) for `/api/internal/*`, e.g. granting the first Admin. Unset = those routes 404                                                                                                                   |
| `SUPABASE_URL`                     | Supabase project URL for Profile image storage (ADR-0022). Set all three storage vars or none; none = uploads off                                                                                                                   |
| `SUPABASE_SECRET_KEY`              | Supabase secret key; server-only, writes the Profile image bucket                                                                                                                                                                   |
| `PROFILE_IMAGE_BUCKET`             | Public bucket for Profile images: `profile-images-dev` locally, `profile-images` in production                                                                                                                                      |

> **Helpers live in `src/env/`.** An optional setting is `blankAsUnset(schema)`: `.env.example` ships them empty,
> and empty means unset. A group that is all or nothing (the OAuth pairs, the Own-key pair, the Supabase trio) is
> one `allOrNone(keys, message)` check. Never write a new `z.preprocess` for blank or a hand-rolled pair check.
> A variable the schema requires gets its placeholder in `env/placeholders.ts`, the one list `test/setup.ts` and
> `generate:openapi` both fill.
>
> **`env.ts` rule:** All env vars are Zod-validated in `src/env.ts` and fail loudly at startup before any listener is bound. Never read `process.env.*` directly anywhere in the backend — always import from `@server/env`.
> The only code that touches `process.env` is what runs before `env.ts` parses it: `env/placeholders.ts`, which `src/test/setup.ts` and `src/scripts/generate-openapi.ts` call to fill placeholders with `??=`.
>
> **Telemetry:** `@nebula-chat/otel` never reads `process.env`: `createServiceLogger('server', env)` and `initTelemetry(…, { telemetryEnv: env })` take the parsed `OTEL_*` and `LOG_*` variables declared in `src/env.ts`. See [ADR-0007](../../docs/adr/0007-otel-lib-and-fastify-native-logger.md) for why.

The `BETTER_AUTH_*`, `GUEST_MESSAGE_ALLOWANCE` and `GOOGLE_*`/`GITHUB_*` vars feed `@nebula-chat/auth`. [ADR-0010](../../docs/adr/0010-better-auth-for-auth.md) has the decisions behind it.

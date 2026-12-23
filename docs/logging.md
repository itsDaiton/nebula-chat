# Logging and tracing

> For people. It explains how things fit together; the code is the authority on details.

How logs and traces work in Nebula Chat, and the conventions every line follows.
For the decisions behind them, see
[ADR-0017](./adr/0017-structured-logging-conventions.md) (the conventions) and
[ADR-0007](./adr/0007-otel-lib-and-fastify-native-logger.md) (one logger, no
`pino-http`).

## The short version

- Every logger comes from `createServiceLogger()` (an app) or `createLogger()` (a test or tool) in `@nebula-chat/otel`. Inside a
  request you use `req.log`; outside one you import `@server/logger`. You
  never call `console.*`.
- Every line is written with `logEvent(logger, level, event, attributes, msg)`:
  a stable `event.name`, a human `msg`, and flat dotted attributes from a typed
  catalogue. An unknown event or attribute key does not compile.
- An error is logged **once, by whoever handles it**, under `err`.
- Each unit of work writes **one** summary line at `info`. Progress inside it is
  `debug`.
- Lines go to stdout, and also to Loki over OTLP when `OTEL_LOGS_EXPORTER=otlp`
  ([Exporting logs](#exporting-logs)). Grafana links them to their traces.

```mermaid
flowchart LR
  code["logEvent · req.log<br/>server and worker"] --> pino["Pino instance<br/>createLogger: redaction,<br/>trace_id / span_id mixin"]
  pino --> stdout["stdout<br/>JSON, or pino-pretty in development"]
  pino -->|"OTEL_LOGS_EXPORTER=otlp<br/>+ an endpoint"| logsdk["OpenTelemetry logs SDK<br/>batched, OTLP/HTTP"]
  sdk["NodeSDK<br/>auto-instrumentation spans"] -->|"OTEL_EXPORTER_OTLP_ENDPOINT"| traces["OTLP/HTTP traces"]
  logsdk --> loki["Loki<br/>Grafana Cloud · otel-lgtm locally"]
  traces --> tempo["Tempo<br/>Grafana Cloud · otel-lgtm locally"]
  loki <-.->|trace_id| tempo
```

Each process sends straight to the backend; there is no collector in between.

## What a line looks like

```json
{
  "level": 30,
  "time": 1790344183786,
  "service.name": "nebula-chat-server",
  "service.version": "1.13.1",
  "deployment.environment.name": "production",
  "pid": 14328,
  "http.request.id": "req-1",
  "user.id": "9f1c…",
  "nebula.user.kind": "guest",
  "nebula.component": "http",
  "trace_id": "9f453fd8e3035b315ee828354d55bd58",
  "span_id": "d59ebb6660ee6d35",
  "event.name": "http.request.completed",
  "http.request.method": "GET",
  "url.path": "/api/sessions",
  "http.route": "/api/sessions",
  "http.response.status_code": 200,
  "nebula.duration_ms": 5.06,
  "msg": "GET /api/sessions 200 · 5.06 ms"
}
```

- **`event.name`** is a stable dotted identifier. Filter and alert on it, never
  on `msg`.
- **`msg`** is for people. It may include values:
  `Direct reply completed · gpt-4o-mini · 1234 tokens · 3.2 s`.
- **Attribute keys are flat dotted strings** (`"user.id"`), never nested
  objects. Pino does not deep-merge, so a bound `user: {…}` plus a call-site
  `user: {…}` would emit a duplicate JSON key.
- **The one nested value is `err`.** It stays an object so the serializer can
  emit its `type`, `message`, `stack` and `cause`. A thrown non-Error (a bare
  string) is still emitted as `{ type, message }`.
- **Every line carries the service fields**: `service.name`, `service.version`,
  `deployment.environment.name` and `pid`. There is no `hostname`.
- **Every line written inside a span carries `trace_id` and `span_id`**, stamped
  by a mixin in `createLogger` (see [Tracing](#tracing)).

## Where lines come from

There is **one Pino instance** on the server's runtime path, created in
[`apps/server/src/logger.ts`](../apps/server/src/logger.ts):

```ts
export const { logger, serviceName: SERVICE_NAME } = createServiceLogger('server', env);
```

`createServiceLogger(service, env)` takes the app's parsed env and stamps `service.name` (one name per
service), the version from the package's `package.json`, the level,
overrides and the opt-in OTLP log export. The lib never reads `process.env`, and `createLogger` itself
requires a `serviceName`: a line that cannot say who wrote it is noise.
`server.ts` hands this instance to `initTelemetry` and to
`buildApp({ logger })`, which passes it to Fastify's `loggerInstance`. So
`app.log`, every `req.log`, and every import of `@server/logger` share it.

| Where you are              | Use              | Why                                                              |
| -------------------------- | ---------------- | ---------------------------------------------------------------- |
| Inside a request           | `req.log`        | Carries `http.request.id`, and the User once a gate has run      |
| No request in scope at all | `@server/logger` | Startup, shutdown, and the Redis/Postgres/better-auth singletons |

The libs never create a logger: `@nebula-chat/redis`, `@nebula-chat/db` and
`@nebula-chat/auth` log only through the one they are given. The worker follows
the same rules: `@worker/logger` outside a job, the job's bound child inside one.

## What to log

- **Once, where it is handled.** Code that throws does not log. A 4xx writes nothing: the caller was told.
- **One `info` summary per unit of work** (a request, a reply, a Run, a job); progress inside it is `debug`. `error` means a human
  should look; `warn` means degraded but handled, such as a cache that failed open.
- **Filter and alert on `event.name`, never `msg`.** Someone may query an event, so add a new one rather than repurpose it.
- **Bind shared context once** with `bindAttributes`; derive `componentLogger` from a logger that has no component yet, or the
  key is written twice.
- **The Session is `nebula.session.id`.** OTel's `session.id` means a browsing session.
- **Never:** Message content, prompts, completions, tokens, emails, names, cookies, `Authorization` headers, API keys. Redaction is a
  second line of defence and cannot see inside a value: a route with a token in its path adds a pattern to
  [`requestPath.ts`](../apps/server/src/utils/requestPath.ts), and free text from a provider goes through `scrubSecrets`.
- **Never add `pino-http` or a Fastify logger plugin:** it logs every request twice under two request ids.
- The `libs/db` migration scripts, `generate-openapi.ts` and the browser stay outside Pino on purpose.

## Levels

| Level   | Meaning                                              | Examples                                                                      |
| ------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| `fatal` | The process is about to exit                         | `server.start.failed`                                                         |
| `error` | Something failed and a human should look             | a 5xx, a failed reply, an unexpected exception                                |
| `warn`  | Degraded but handled; the user is unaffected or told | a fail-open cache failure, a rate-limited reply, an OTel start failure        |
| `info`  | One summary per unit of work, plus lifecycle         | `http.request.completed`, `chat.reply.completed`, `server.started`            |
| `debug` | Progress inside a unit                               | `http.request.received`, `llm.stream.started`/`finished`, `cache.read.failed` |
| `trace` | Per-chunk detail                                     | — (nothing logs per Streaming token today)                                    |

## Per-component levels

`LOG_LEVEL` (default `info`) is the root level. `LOG_LEVEL_OVERRIDES` raises or
lowers one `nebula.component` without touching the rest:

```bash
# see every cache hit, save and failure; keep better-auth to warnings
LOG_LEVEL_OVERRIDES=redis=debug,auth=warn pnpm --filter @nebula-chat/server dev
```

It is comma-separated `component=level` pairs. `silent` mutes a component. An
unknown level fails env parsing at boot; a component name no logger uses is
inert. An override may sit **below** the root level: Pino filters per logger
instance, not at the destination, so a `debug` component under an `info` root
still writes its `debug` lines.

`OTEL_LOG_LEVEL` works the same way for the SDK's own diagnostics. It is
independent of both.

All three are read once at boot, so changing one means a restart
([ADR-0044](./adr/0044-log-levels-change-by-restart.md)).

## Development format

In development, `pino-pretty` renders `event.name · msg` as the headline and
hides the service fields and `pid`. The timestamp is local time, the same clock
`tsx watch` uses for its restart line. The JSON `time` field stays epoch ms:

```text
[13:50:04] INFO: http.request.completed · GET /nope 404 NotFound · 0.55 ms
    http.request.id: "req-2"
    nebula.component: "http"
    url.path: "/nope"
    error.type: "NotFound"
```

## Tracing

`initTelemetry(SERVICE_NAME, { logger, telemetryEnv: env })` starts the OpenTelemetry Node SDK with
auto-instrumentation for HTTP, Postgres and Redis. **The tracer is always on.**
`OTEL_EXPORTER_OTLP_ENDPOINT` decides only whether spans are _exported_:

| Variable                      | Effect                                                                  |
| ----------------------------- | ----------------------------------------------------------------------- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Where to send spans. Unset = spans are created (and logged) but dropped |
| `OTEL_LOG_LEVEL`              | Verbosity of the SDK's _own_ diagnostics (default `error`)              |

With the endpoint unset, the SDK starts with a span processor that discards
every span, and with metrics exporting pinned to nothing. Both matter: with zero
span processors `NodeSDK` installs no tracer provider, so spans stay
non-recording and no line gets a `trace_id`; and with those options simply left
out, it falls back to env-driven OTLP exporters pointed at localhost. Log
exporting is always set explicitly, and is on only when opted into (see
[Exporting logs](#exporting-logs)).

`trace_id`/`span_id` come from a Pino `mixin` that reads the active span through
`@opentelemetry/api` at write time. Not from `@opentelemetry/instrumentation-pino`,
which is disabled: Pino is loaded through `@nebula-chat/otel` _before_
`initTelemetry` runs, so that instrumentation could never patch it, and it could
only add duplicate keys. stdout JSON stays the source of truth; exporting logs
over OTLP is a second destination next to it (see [Exporting logs](#exporting-logs)).

### The import-ordering trap

Auto-instrumentation patches modules as they load, so anything imported _before_
`initTelemetry` runs is never instrumented. In `server.ts` only
`@nebula-chat/otel`, `@server/env` and `@server/logger` sit above the call,
none of them an instrumentation target; `@server/app` with its
`http`/`pg`/`redis` graph sits below it.

**This works only because the server compiles to CommonJS**, where TypeScript
emits each `import` as a `require` in source position. Under real ESM every
import hoists and the ordering silently stops working — no error, just no
spans. If the server ever moves to ESM, `initTelemetry` has to move into its own
first-imported module. Don't let an import sorter reorder that file.

The same trap bites `pnpm dev` today: under `tsx` nothing is instrumented, so
dev lines carry no `trace_id`, and no request spans reach Tempo. Logs are still
exported, just without a trace to link to. The compiled build
(`pnpm build && pnpm start`) is instrumented. Use it when you need traces locally.

### Across the queue

`enqueueDirectReply` runs under a producer span and copies the active context into the job payload's
`traceparent`/`tracestate` (`injectTraceContext`). The worker's processor extracts it
(`extractTraceContext`), runs the job as a consumer span and wraps the model call in a child span
(`withSpan`), so one reply is one trace. A job with no context starts its own root.

### Shutdown

`shutdownTelemetry()` flushes pending spans (and exported log records) and stops the SDK. It is idempotent:
the lib's own `SIGTERM` hook and each app's shutdown sequence (`createShutdown`)
share one flush. It never rejects, and it stops waiting after a fixed 2s
(`SHUTDOWN_FLUSH_CAP_MS`). A reachable collector finishes well within that. An
unreachable one makes the exporter retry for about 8s, which would hold the
process open and delay every `tsx watch` restart, since tsx waits for the old
process to exit. A flush that fails or is cut off is reported by the SDK through
`otel.diag.log`. The server awaits the flush alongside `app.close()` and then
exits.

The server also passes `graceMs` (10s) to `createShutdown`: a close still pending after that logs
`server.shutdown.failed` and exits 1, and a second signal exits 1 at once. Fastify force-closes open
connections on `app.close()`, so a reply stream cannot hold the port. The worker sets no `graceMs` and waits as before.

### If tracing seems broken

The SDK reports its own failures through OpenTelemetry's `diag` channel, which is
routed into Pino as `event.name: otel.diag.log` from `nebula.component: otel`,
rather than to the console. So:

```bash
# see what the SDK itself is complaining about
OTEL_LOG_LEVEL=debug pnpm --filter @nebula-chat/server start
```

A failed `sdk.start()` logs `otel.start.failed` at `warn` and leaves the server
running without tracing: observability never takes the service down.

## Exporting logs

Every line can also go over OTLP to a log backend: Grafana Cloud Loki in
production, the `otel-lgtm` container locally. stdout JSON stays the source of
truth, and export is **opt-in**
([ADR-0023](./adr/0023-otlp-log-export-through-the-logs-sdk.md)):

| Variable                           | Effect                                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `OTEL_LOGS_EXPORTER`               | `otlp` turns export on. Unset or `none` = stdout only                                  |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | Where to send logs instead: the full URL, used as is (`http://localhost:4318/v1/logs`) |
| `OTEL_EXPORTER_OTLP_ENDPOINT`      | The shared endpoint (as for traces); logs go to its `/v1/logs` when the above is unset |

Both an opt-in and an endpoint are needed. Unlike the OTel default,
`OTEL_LOGS_EXPORTER` unset means off: an endpoint set for traces does not start
spending log quota. With export off there is no exporter, no connection, and
stdout is byte-for-byte what it was.

How it works: `createLogger` writes to a Pino multistream, stdout first, then a
destination that hands each serialized line to the OpenTelemetry logs SDK, which
`initTelemetry` registers and batches over OTLP. Because it takes the serialized
line:

- **Redaction applies to the export too.** A censored key is `[Redacted]` in Loki.
- **The record links to its trace.** It carries the active span the
  `trace_id`/`span_id` mixin stamped, as OTLP trace context.
- **The line keeps its shape.** `msg` is the body, the level the severity
  (`info` → `INFO`, severity text `info`), `time` the timestamp. Every other key
  is an attribute, `event.name` and `err` (as a nested map) included. Left out:
  `trace_id`/`span_id` (the record's trace context), and `service.name` and `pid`,
  which the resource carries with the process and host attributes.

Two kinds of line stay on stdout only:

- **The export pipeline's own**, anything from `nebula.component: otel`
  (`otel.started`, `otel.diag.log`, `otel.start.failed`, the lines below). Exported, every failed
  export would write a line that becomes the next failed export.
- **Lines written before `initTelemetry`.** None today.

A backend that is down, refuses a batch or does not answer within 15 seconds
never blocks or fails a request. The first failed batch writes one `warn`,
`otel.log_export.failed` with `err`; the first batch delivered after it writes
`otel.log_export.restored` at `info`. Batches lost in between are on stdout only.

**Volume.** An exported line comes to about 1.4 KB in Loki once structured
metadata is counted. Grafana Cloud's free tier caps logs at 50 GB a month,
around 35 million lines or 13 a second sustained, against roughly one `info`
line per request today. `LOG_LEVEL=debug` multiplies that while it is set.

## Reading it in Grafana

### Locally

`docker-compose.yml` runs `grafana/otel-lgtm`, which accepts OTLP directly — no
Collector needed — and bundles Grafana, Tempo and Loki, with the datasources
already linking a trace to its log lines and back:

```bash
podman compose up -d otel-lgtm
```

Then in `apps/server/.env` set:

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_LOGS_EXPORTER=otlp
```

Run the compiled server, `pnpm --filter @nebula-chat/server start` (which loads
that file); `pnpm dev` exports logs but no traces (see
[the import-ordering trap](#the-import-ordering-trap)).

On boot the server writes one `otel.started` line saying what it exports and
where, e.g. `Exporting traces and logs over OTLP to http://localhost:4318`. No
such line means nothing leaves the process: the two variables are still
commented out, or `libs/otel` is an old build (`pnpm build:libs` after pulling).
`logs stay on stdout` means `OTEL_LOGS_EXPORTER=otlp` is missing.

The compose file sets `GF_PLUGINS_PREINSTALL_AUTO_UPDATE=false`. With internet
access, Grafana 13 otherwise stops its bundled Loki, Tempo and Prometheus plugins
to update them, fails to write the update in the hardened container, and never
starts them again ([grafana/grafana#132528](https://github.com/grafana/grafana/issues/132528)):
the dashboard's **Logs** and **Traces** pickers come up empty.

Open Grafana at <http://localhost:3001> (3001, because the server itself uses
3000):

- **Nebula Chat · Server** opens as the home page, provisioned from the repo
  (see [The dashboard](#the-dashboard)); it is also under **Dashboards → Nebula
  Chat**. You are an anonymous admin, so there is no login. Grafana's own
  welcome page is skipped because its per-user panels answer an anonymous
  visitor with an "Unauthorized" toast.
- **Explore → Tempo**: open a trace, then **Logs for this span** for its lines in
  Loki.
- **Explore → Loki**: open a line; its `trace_id` links to the trace in Tempo.

### In production

Nothing to deploy. The app speaks plain OTLP, so you point it at a hosted
endpoint and set the auth header — no Collector, no sidecar. On Render:

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=<vendor OTLP endpoint>
OTEL_EXPORTER_OTLP_HEADERS=<vendor auth header>
OTEL_LOGS_EXPORTER=otlp   # leave unset to export traces only
```

The exporters are constructed with no arguments and read those standard
`OTEL_*` vars themselves, so switching vendors needs no code change. The target
is Grafana Cloud's free tier, which is hard-capped rather than overage-billed:
its OTLP gateway takes traces and logs at the one endpoint.

The dashboard deploys itself. On every push to `main` that changes
`grafana/dashboards/`, the
[`deploy-grafana-dashboards.yml`](../.github/workflows/deploy-grafana-dashboards.yml)
workflow uploads each JSON there to Grafana Cloud by `uid`, overwriting the
existing dashboard in place; run it from the Actions tab for an on-demand
upload. Its datasources are variables, so it picks the stack's logs and traces
datasources without editing. One-time setup before the first run:

- In Grafana Cloud, **Administration → Users and access → Service accounts**:
  create a service account with the **Editor** role (it writes dashboards) and
  add a token to it.
- In the GitHub repository settings, store that token as the
  `GRAFANA_API_TOKEN` secret and set the `GRAFANA_URL` variable to the stack URL
  (`https://<stack>.grafana.net`). An optional `GRAFANA_FOLDER_UID` variable
  targets a folder; without it the dashboard lands in General.

This token is not the OTLP token in `OTEL_EXPORTER_OTLP_HEADERS`; never reuse
one for the other, and never paste either into an issue, PR or chat.

If a trace's **Logs for this span** finds nothing, give the stack's Tempo
datasource the settings `otel-lgtm` ships with: under **Trace to logs**, the logs
datasource, the tag `service.name` mapped to `service_name`, and the query
`{${__tags}} | trace_id = "${__trace.traceId}"`.

Two caveats on Render's free plan: the service sleeps when idle, so telemetry
exists only while it is awake; and span export is gated on
`OTEL_EXPORTER_OTLP_ENDPOINT` specifically — setting only the more specific
`OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` exports no spans.

### Querying logs

Loki stores each exported line's attributes as structured metadata, with dots
turned into underscores: `event.name` is `event_name`, `http.response.status_code`
is `http_response_status_code`. Only `service_name` is a stream label, so every
query starts from it:

```logql
{service_name="nebula-chat-server"} | event_name="chat.reply.completed" | nebula_outcome="failed"

sum by (http_route) (count_over_time({service_name="nebula-chat-server"} | event_name="http.request.completed" [5m]))

quantile_over_time(0.95, {service_name="nebula-chat-server"} | event_name="http.request.completed" | unwrap nebula_duration_ms [5m]) by (service_name)
```

The level is `severity_text` (`info`, `warn`, …). A line filter (`|= "…"`)
searches `msg` only; filter attributes by name instead.

### The dashboard

`grafana/dashboards/nebula-chat-server.json` reads the server's logs and traces:
request rate, 5xx rate and latency per route; Direct replies by outcome, tokens
and duration per model; lines by level, warnings and errors by event, the log
lines themselves; and failed and slow traces. Server starts are annotations.
Every panel is LogQL or TraceQL, so it needs no metrics.

The same JSON runs locally and in Grafana Cloud because no panel names a
datasource: they use the **Logs** and **Traces** variables, which default to
the instance's Loki and Tempo. **Service** defaults to _All_ (`.+`): with a
single service picked before Loki holds any of its lines, every query would be
`{service_name=~""}`, which Loki rejects, so each panel would show an error
instead of "No data". Keep it that way when editing:

1. Edit it in local Grafana; the provisioning allows saving from the UI.
2. **Export → Export as code**. Under _Advanced options_ pick the **Classic**
   model and **JSON**, and leave _Share dashboard with another instance_ off, so
   the datasource variables stay variables.
3. Save it over the file in `grafana/dashboards/`. Local Grafana reloads it
   within 10 seconds; merging it to `main` uploads it to Grafana Cloud (see
   "In production").

## Deliberately outside this pipeline

Three things do not go through Pino, on purpose. Don't "fix" them:

- **`libs/db` migration scripts** — `migrate.ts` and `baseline.ts` use
  `console.log`. They are CLI tools run by a human via `pnpm db:migrate`;
  structured JSON would be worse than plain text for that audience.
- **`generate-openapi.ts`** — writes with `process.stdout.write` /
  `process.stderr.write`, same reasoning.
- **The frontend** — browser logging is a separate concern entirely.

## Known gaps

- **No traces under `tsx`.** See [the import-ordering trap](#the-import-ordering-trap).
  Exported logs from `pnpm dev` have no trace to link to.
- **SDK diagnostics are not in Loki.** `otel.diag.log` and the other `otel`
  component lines stay on stdout (see [Exporting logs](#exporting-logs)).
- **`@nebula-chat/redis` failures carry no request context.** The lib logs
  through the logger `src/redis.ts` built it with at startup, so a
  `cache.*.failed` line has no `http.request.id` or `user.id`. The server's own
  cache lines (`cache.read.failed`) are written through `req.log` and carry both.
- **Drizzle query logging is off.** `createDbClient` gives Drizzle no `logger`
  option, so SQL is never logged. Wiring it to Pino is a reasonable follow-up
  ticket.
- **No metrics.** Traces and logs only; the dashboard derives its rates and
  percentiles from log lines. `@fastify/under-pressure` exposes event-loop health
  in the meantime.

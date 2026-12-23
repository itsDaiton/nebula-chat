# Logging and tracing

One Pino logger per process, typed events, OpenTelemetry traces. Event names and attribute keys are typed in
[`libs/otel/src`](../libs/otel/src), and lint rejects `console.*` and an `error` key. This file holds what neither checks.
Decisions: [ADR-0017](./adr/0017-structured-logging-conventions.md), [ADR-0007](./adr/0007-otel-lib-and-fastify-native-logger.md),
[ADR-0023](./adr/0023-otlp-log-export-through-the-logs-sdk.md), [ADR-0044](./adr/0044-log-levels-change-by-restart.md).

```mermaid
flowchart LR
  code["logEvent · req.log<br/>server and worker"] --> pino["Pino instance<br/>redaction, trace ids"]
  pino --> stdout["stdout"]
  pino -->|"OTEL_LOGS_EXPORTER=otlp"| loki["Loki"]
  sdk["auto-instrumentation"] -->|"OTEL_EXPORTER_OTLP_ENDPOINT"| tempo["Tempo"]
  loki <-.->|trace_id| tempo
```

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

## Traps

- **Import order.** Auto-instrumentation patches modules as they load, so in `server.ts` only `@nebula-chat/otel`, `@server/env` and
  `@server/logger` may sit above `initTelemetry`. It works because the server compiles to CommonJS; under ESM the imports hoist and
  spans silently vanish.
- **No traces under `pnpm dev`** for the same reason (`tsx`). Use `pnpm build && pnpm start` when you need them.
- **Zero span processors means no `trace_id`.** With no endpoint the SDK still gets a processor that discards spans; leaving the
  exporter options out instead makes it call localhost.
- **Lines from the `otel` component stay on stdout.** Exported, each failed export would write the line that fails next.
- **`OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` alone exports nothing;** span export is gated on `OTEL_EXPORTER_OTLP_ENDPOINT`.
- **Redis lib failures carry no request or User:** the lib logs through the logger it was built with at startup.

## Seeing more

`LOG_LEVEL_OVERRIDES=redis=debug,auth=warn` sets one `nebula.component` apart from `LOG_LEVEL`; `OTEL_LOG_LEVEL=debug` shows the SDK's own
trouble. All are read at boot.

## Grafana locally

`podman compose up -d otel-lgtm`, set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` and `OTEL_LOGS_EXPORTER=otlp` in
`apps/server/.env`, run the compiled server, and open <http://localhost:3001>. The server's `otel.started` line says what it exports;
no such line means nothing leaves the process. Keep `GF_PLUGINS_PREINSTALL_AUTO_UPDATE=false` in the compose file: otherwise Grafana 13
stops its bundled plugins to update them, fails, and never starts them again
([grafana/grafana#132528](https://github.com/grafana/grafana/issues/132528)).

## Grafana in production

Set `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS` and `OTEL_LOGS_EXPORTER=otlp` on Render. A line costs about 1.4 KB in
Loki against a 50 GB monthly cap, so `LOG_LEVEL=debug` is expensive while it is on.

[`deploy-grafana-dashboards.yml`](../.github/workflows/deploy-grafana-dashboards.yml) uploads `grafana/dashboards/` on every push to `main`. It
needs, once:

- a Grafana Cloud service account with the **Editor** role, its token in the `GRAFANA_API_TOKEN` secret (never the OTLP token);
- the `GRAFANA_URL` variable (`https://<stack>.grafana.net`), and optionally `GRAFANA_FOLDER_UID`.

If **Logs for this span** finds nothing, set the Tempo datasource's **Trace to logs**: the logs datasource, the tag `service.name` mapped to
`service_name`, and the query `{${__tags}} | trace_id = "${__trace.traceId}"`.

## Querying

Loki turns dots into underscores, and only `service_name` is a stream label:

```logql
{service_name="nebula-chat-server"} | event_name="chat.reply.completed" | nebula_outcome="failed"
```

## Editing the dashboard

Edit in local Grafana, then **Export → Export as code**, model **Classic**, format **JSON**, with _Share dashboard with another
instance_ off, and save over the file in `grafana/dashboards/`. Panels must keep using the **Logs** and **Traces** variables, and
**Service** must default to _All_: with an empty Loki any other default is a query Loki rejects.

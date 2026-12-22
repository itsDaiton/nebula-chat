# ADR-0044: Log levels change by env var and restart, not at runtime

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** @itsDaiton
- **Related:** supersedes [ADR-0020](./0020-runtime-log-level-switching.md) (runtime switching),
  [ADR-0034](./0034-reading-log-levels-from-every-instance.md) (reading levels back) and
  [ADR-0039](./0039-admins-change-log-levels-and-revert-by-expiry.md) (Admins changing them)

## Context

Changing a log level without a restart took a message protocol over Redis, a registry of live loggers, two sets of
routes, a CLI command and a panel on the Operations page. Levels rarely need changing, and `LOG_LEVEL` and
`LOG_LEVEL_OVERRIDES` already set the root's and every component's.

## Decision

1. **Levels are read once at boot**, from `LOG_LEVEL`, `LOG_LEVEL_OVERRIDES` and `OTEL_LOG_LEVEL`. The runtime routes,
   `nebula log-level` and the Operations panel are gone.
2. **Worker liveness is a subscriber count.** The Operations page counted the workers that answered a level request.
   Now each worker subscribes to one `worker-presence` channel, and the server publishes an empty message on it:
   `PUBLISH` returns how many are subscribed, and wakes none.
3. **`log_level.changed` stays readable in the Audit log.** The log is append-only and older entries carry the action, so it
   stays in the database's check constraint and the read schema, but nothing writes it.

## Considered options

- **Keep the operator route, drop the dashboard and the read-back.** Rejected: most of the cost is the logger registry and
  the broadcast, which every variant needs.
- **BullMQ's `getWorkers()` for liveness.** Rejected: it relies on `CLIENT LIST`, which some hosted Redis services refuse;
  BullMQ then reports one worker whatever the truth.

## Consequences

- A level change is a redeploy on Render. The restart can hide the problem being chased, and a worker finishes or hands
  back its jobs first.
- A worker that is connected but stuck still counts as answering; it used to have to reply.
- While a deploy is under way, a worker on the previous build shows as not answering.

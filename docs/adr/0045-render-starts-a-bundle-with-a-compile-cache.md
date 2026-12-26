# ADR-0045: Render starts one bundled file with a V8 compile cache

- **Status:** Accepted
- **Date:** 2026-12-26
- **Deciders:** @itsDaiton
- **Related:** [ADR-0007](./0007-otel-lib-and-fastify-native-logger.md) (telemetry patches modules as Node requires them),
  [ADR-0013](./0013-worker-app-owns-all-llm-execution.md) (a sleeping worker is woken by a ping)

## Context

On Render's free plan both apps sleep when idle and get a tenth of a CPU, so a returning User waits for a boot.
Three quarters of that boot was Node finding, reading and compiling thousands of files.

## Decision

1. **`pnpm bundle` runs after `build`, on Render only.** `scripts/bundle-app.ts` bundles the compiled app into
   `dist/src/bundle/`. Local dev, tests and `pnpm start` keep the plain build.
2. **What cannot be bundled stays a package:** native and wasm code (`sharp`, `tiktoken`), `@fastify/swagger-ui`, which serves
   files from its own folder, and `pg` and `ioredis`, which OpenTelemetry patches as Node requires them. The bundle resolves
   them from the app, so the app declares them, at the libs' version through the pnpm catalog.
3. **The same step fills the compile cache by loading modules, never by booting.** It loads what the entry file imports, not
   the entry file, in a process that gets placeholder settings instead of the deployment's and exits if anything connects.
4. **The start command falls back to the plain build** when there is no bundle. A missing or stale cache is ignored by Node.
5. **Work a boot does not need waits for its first use:** `sharp` and the response serializers. `libs/auth` carries only the
   react-email components its emails use, not the whole package.

## Considered options

- **Fill the cache by booting once in the build.** Rejected: that worker would take production jobs.
- **Bundle everything.** Rejected: `pg` and `ioredis` spans disappear without an error.
- **A full source map.** Rejected: Node parses it on the first logged error, and with every dependency in it that took most of
  the free plan's memory. App and lib frames map to their source line, a dependency's frame to its file only.

## Consequences

- A package that reads files beside itself, or that OpenTelemetry should patch, must join `EXTERNAL` in the script. CI boots
  the bundles, which catches a missing file at boot but not one read later.
- The first upload and the first response of each route after a boot pay the cost the boot no longer does.
- A response schema that cannot be serialized fails a test instead of the boot.

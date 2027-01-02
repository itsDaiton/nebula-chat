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
   files from its own folder, `@copilotkit/aimock`, which reads its version from there, and `pg` and `ioredis`, which OpenTelemetry patches as Node requires them. The bundle resolves
   them from the app, so the app declares them, at the libs' version through the pnpm catalog.
3. **The same step fills the compile cache by loading modules, never by booting.** It loads what the entry file imports, not
   the entry file, in a process that gets placeholder settings instead of the deployment's and exits if anything connects.
4. **A bundle that does not start is replaced by the plain build.** `scripts/bundleLauncher.cjs` starts the bundle. If it exits
   with an error before it opens its port, the launcher logs that error and turns the same process into the plain build, so
   signals and exit codes stay as they were. After the port is open a crash is a crash. The start command itself uses the
   plain build when there is no bundle, and Node ignores a missing or stale cache.
5. **Work a boot does not need waits for its first use:** `sharp` and the response serializers. `libs/auth` carries only the
   react-email components its emails use, not the whole package.

## Considered options

- **Fill the cache by booting once in the build.** Rejected: that worker would take production jobs.
- **Boot the bundle once in the build.** Rejected: the worker needs Postgres and Redis to boot, and the build has only
  production's. CI boots both apps against its own.
- **Bundle everything.** Rejected: `pg` and `ioredis` spans disappear without an error.
- **A full source map.** Rejected: Node parses it on the first logged error, and with every dependency in it that took most of
  the free plan's memory. App and lib frames map to their source line, a dependency's frame to its file only.

## Consequences

- A bundled package that uses its own path, or that OpenTelemetry patches, fails the build until it joins `EXTERNAL` or the
  reviewed lists in `scripts/bundleChecks.ts`. A path a package builds another way is not seen.
- Settings that are wrong for both builds are tried twice, and so are logged twice, before the process exits.
- A bundle that hangs, or runs out of memory, before it opens its port is not replaced: Render's health check has to end it.
- The first upload and the first response of each route after a boot pay the cost the boot no longer does.
- A response schema that cannot be serialized fails a test instead of the boot.

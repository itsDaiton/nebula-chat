# AGENTS.md — Backend (`@nebula-chat/server`)

Conventions specific to the Fastify API. See the [root AGENTS.md](../../AGENTS.md) for monorepo-wide commands, git workflow, and cross-cutting rules (no barrels, `type` not `interface`, arrow functions) that also apply here.

---

## Commands

Run from `apps/server` (or `pnpm --filter @nebula-chat/server run <cmd>` from the root):

```bash
pnpm dev              # nodemon (see nodemon.json): restarts on src, .env and built lib changes — assumes lib artifacts already built
pnpm start            # node dist/src/server.js
pnpm bundle           # after build: dist/src/bundle/, what Render starts (ADR-0045)
pnpm generate:openapi # regenerate openapi/openapi.yaml from live route schemas
```

`generate:openapi` needs no `.env` and no env vars. It fills a placeholder for every var `src/env.ts` requires (`env/placeholders.ts`, the list `src/test/setup.ts` uses too) before loading the app, a real var always wins, and no database or Redis connection is opened. The output does not depend on the environment.

`build` and `typecheck` must run via Turbo from the repo root, so workspace lib artifacts (`dist/*.d.ts`) build first: `pnpm turbo run build --filter=@nebula-chat/server` (and `typecheck` likewise).

**`@nebula-chat/db` migrations** (`libs/db` has no separate AGENTS.md):

```bash
pnpm --filter @nebula-chat/db db:push      # sync schema to local DB without migration files (dev)
pnpm --filter @nebula-chat/db db:generate  # generate SQL migration files from schema changes
pnpm --filter @nebula-chat/db db:migrate   # apply pending migration files (production)
pnpm --filter @nebula-chat/db db:baseline  # report journal state; --apply marks existing migrations applied
pnpm --filter @nebula-chat/db db:studio    # open Drizzle Studio GUI
```

`DATABASE_URL` lives in `apps/server/.env`, which the server's `dev`/`start` scripts and every `db:*`
script load through `dotenvx run` — single source of truth (see [server-env](../../.claude/rules/server-env.md)).
`db:migrate` calls the drizzle-orm migrator directly (`libs/db/src/migrate.ts`) rather than `drizzle-kit migrate`, which exits 1 without printing the underlying Postgres error. `db:baseline` is for a database whose schema predates the migration journal: it reports what it would do and only writes with `--apply`.

---

## Directory Layout

`src/` is `app.ts` (the `buildApp()` factory), `plugins.ts` (plugin registration order), `server.ts` (entry: `listen` plus signal handling), `env.ts`
(the only `process.env` reader; its helpers sit in `env/`: `blankAsUnset`, `allOrNone`, one schema per optional group and the shared test and `generate:openapi` placeholders), singletons (`db.ts`, `redis.ts`, `auth.ts`, `logger.ts`), `queue/` (one BullMQ producer per file, and the worker ping) and:

- `modules/<name>/` — one 5-layer module each (below): `chat`, `stream`, `session`, `message`,
  `model`, `profileImage`, `health` (the `/` and `/health` probes: validation and routes only, as it has no logic), `admin` (one feature folder per admin surface, each its own 5-layer module,
  composed by `admin.routes.ts` under `/api/admin`: `admins/` (the Operator's `/api/internal/admins`), `users/`
  (`/api/admin/users`: list, read, a User's Sessions), `moderation/` (restore, grant or revoke Admin, ban and unban,
  under the same prefix), `sessions/` (`/api/admin/sessions` and the audited `/api/admin/sessions/:id`), `runs/`
  (every User's Runs, owner email left out; opening one is the audited `GET /api/runs/:runId`), `overview/` (activity
  KPIs from Users and Messages), `operations/` (worker
  liveness from the presence channel's subscriber count plus BullMQ queue counts and the latest failed jobs), `usage/`
  (`/api/admin/usage/{series,detail,totals}`: per-Model prompts, tokens and estimated spend per UTC day from user
  Messages and the Model call ledger)), `audit` (the Audit log
  writer and `GET /api/admin/audit`),
  `run` (`GET /api/runs/:runId`: a Run with its Brief and Steps for its owner, or for an Admin, whose read is audited; and the service that cancels Runs waiting on a Clarifying question: stop,
  Archive, Ban), and `user` (a repository and `userService.touchLastActive`, the send path's `lastActiveAt` write), `modelCall` (a repository for the Spend allowance's monthly cost sum, and `modelCall.spend.ts`, the one definition of a Model call's cost: Operator spend with Own-key calls excluded, and a Message's cost with every call),
  `live` (`GET /api/live`, the Live channel's WebSocket: `live.hub` holds this instance's sockets per User, `live.heartbeat` ends half-open ones, and any service calls `liveService.publish` after its write commits; `liveService.revoke` closes all of a User's sockets),
  `mockSession` (`GET /api/mock-session`: whether the caller may start a Mock Session and its scenarios; its service is the one reader of `MOCK_MODE`, which Session creation and the send path ask),
  and `ownKey` (`/api/own-keys`: Own keys encrypted to the worker public key, and the selection that picks the key reference sent at enqueue).
  A module may add hooks (`<module>.hook.ts`, each exported as `<what>Hook`; see [server-modules](../../.claude/rules/server-modules.md)) and helpers beside its layers.
- `plugins/` — Fastify plugins: request logging (and `logController`, Fastify's own-log hook), `db`, `redis`, `openapi` (the Swagger config and tag list, Swagger UI and `/openapi.json`; boot fails on a route tag it does not declare),
  `websocket` (`@fastify/websocket`, registered before any route; closes every socket with 1001 on shutdown),
  `rateLimit` (the limiter, keyed on `CF-Connecting-IP`), `privilegedRoutes` (the `/api/internal/*` and `/api/admin/*` scopes with their rate limits), and `authGate` (mounts `/api/auth/*` and answers `/api/auth/admin/*`, dot segments resolved, with NotFound; `@nebula-chat/auth` refuses them too,
  its `onRoute` hook attaches the gate for each route's Access level, fills in the level's security, error responses and description sentence (`accessLevel.ts`), and fails boot on a route without one).
  Its parts sit in `plugins/authGate/`: `sessionData` (`getSessionData`, what handlers read), `gates` (the session gates and `isActingAdmin`, for a route an Admin may use more widely than a User), `operatorGate`, `accessLevel`, `accessHook` and `authRoutes`.
- `errors/` — the global error handler. `config/` — CORS allowlist, pagination. Security headers (helmet) and the mutation Origin check are root plugins in `plugins/`. `utils/` — small shared helpers,
  including `pagination.ts` and `query/*` (the limit, cursor, order, boolean, search, time and id schemas, the page response, keyset cursors and page slicing every list builds from), `utcDays.ts` and `stats.ts` (the UTC-day ranges, day lists, SQL day bound and `sum`/`ratio` that Overview and Usage share),
  and `perUserLimit.hook.ts` (a route's per-User hourly cap).
- `test/` — the shared harness (`createTestApp`, reply streams, pub/sub, profile image store).

Redis lives in the `@nebula-chat/redis` lib ([ADR-0009](../../docs/adr/0009-nebula-chat-redis-lib.md)),
registered by `plugins/redis.plugin.ts`, which closes the job queue and then the toolkit on shutdown.

---

## Module Pattern

Every feature module follows this strict 5-layer convention. Add files in this order when creating a new module:

```text
1. <module>.types.ts        — TypeScript types / DTOs (no logic)
2. <module>.validation.ts   — Zod schemas for request body/params/query/response
3. <module>.repository.ts   — Raw Drizzle queries; no business logic (omit if no DB access)
4. <module>.service.ts      — Business logic; calls repository; never touches req/res
5. <module>.routes.ts       — FastifyPluginCallbackZodOpenApi default export; schema blocks, hook chain and the handlers, which only call the service and send
```

A module that serves several independent surfaces splits into feature folders (`modules/admin/<feature>/<feature>.<layer>.ts`), each with its own layers, so a change to one feature touches only its folder. The layer rules in `.dependency-cruiser.cjs` cover both depths. A module reads another module's data through that module's service, never its repository (same file).

New modules must be mounted in `buildApp()` in `src/app.ts` via `app.register(plugin, { prefix: '/api/<module>' })`.
The one exception is `chat`, mounted at `/api`: sending lives under the Session it goes to
(`/api/sessions/:sessionId/messages`, ADR-0014). No separate OpenAPI registry step — the `schema:` block on each route is the single source of truth for both validation and documentation.

**`app.ts` is wiring only.** It calls `registerPlugins` (`src/plugins.ts`, the plugin order) and registers route modules, so nothing new grows it: option objects, key generators, limit constants and groups of scoped routes go in a plugin under `plugins/` (or a helper under `utils/`) that `app.ts` imports and registers. A new route module is the one line it gains.

---

## Topic rules

Each topic lives in a path-scoped rule under [`.claude/rules/`](../../.claude/rules/). Claude Code loads one
when it reads a matching file; any other agent opens the file when it works in that area.

| Rule                                                                  | Covers                                                     |
| --------------------------------------------------------------------- | ---------------------------------------------------------- |
| [server-error-handling](../../.claude/rules/server-error-handling.md) | `AppError` classes, the error envelope, the global handler |
| [server-logging](../../.claude/rules/server-logging.md)               | `logEvent`, `req.log`, what never to log                   |
| [server-access](../../.claude/rules/server-access.md)                 | Access levels: every route declares one, deny by default   |
| [server-modules](../../.claude/rules/server-modules.md)               | Feature folders, what features may share, `shared/`        |
| [server-validation](../../.claude/rules/server-validation.md)         | Zod schemas, `jsonResponse`, route `schema:` blocks        |
| [server-database](../../.claude/rules/server-database.md)             | Drizzle schema, repositories, migrations                   |
| [server-redis](../../.claude/rules/server-redis.md)                   | `@nebula-chat/redis` use, stream owners, the reply queue   |
| [server-messaging](../../.claude/rules/server-messaging.md)           | Sending a Message and relaying its reply stream            |
| [server-openapi](../../.claude/rules/server-openapi.md)               | Spec generation and regenerating the API clients           |
| [server-env](../../.claude/rules/server-env.md)                       | `.env` loading, `env.ts`, every variable                   |
| [server-testing](../../.claude/rules/server-testing.md)               | Backend test commands, `app.inject()`, mocking boundaries  |

## Path Aliases

The backend uses `@server/*` as a path alias for `src/*`:

```ts
import { db } from '@server/db';
import { errorHandler } from '@server/errors/error.handler';
```

Never use relative paths in the backend. Aliases are configured in `tsconfig.json` and resolved at build time by `tsc-alias`.

Static imports stay extensionless. A dynamic `import()` needs a `.js` extension (`await import('@server/app.js')`): under `"module": "node20"` it is emitted as a real ESM import, which resolves like ESM.

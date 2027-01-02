---
paths:
  - 'apps/server/src/**/*.repository.ts'
  - 'apps/server/src/db.ts'
  - 'apps/server/src/utils/query/**'
  - 'apps/server/src/utils/query/pagination.ts'
  - 'apps/server/src/utils/time/utcDays.ts'
  - 'apps/server/src/modules/modelCall/**'
  - 'libs/db/**'
---

# Database — Drizzle

Schema lives at `libs/db/src/schema.ts` (`@nebula-chat/db`). The domain tables are `users`, `sessions`, `messages`; better-auth owns `session`, `account`, `verification`, `two_factor` and `device_code` (see [ADR-0010](../../docs/adr/0010-better-auth-for-auth.md)). `sessions.userId` is **NOT NULL** — every session has an owner. See [GLOSSARY.md](../../GLOSSARY.md) for the domain vocabulary.

**Rules:**

- All Drizzle queries go in `*.repository.ts` files — never in services or routes.
- The DB client is created in `src/db.ts` via `createDbClient` from `@nebula-chat/db`. Always import `db` from `@server/db`.
- The server keeps 4 connections open while idle (`keptConnections`). Supabase's session pooler allows 15 by default, shared by
  the server, the worker, migrations and both sides of a deploy, so raise it only within that.
- After changing the schema run `pnpm --filter @nebula-chat/db db:generate` in dev or `pnpm --filter @nebula-chat/db db:migrate` in prod. Never edit an applied migration; write a follow-up one, and use `db:generate`, not `db:push`, whenever production needs the change.
- Every foreign-key column leads an index, partial (`where … is not null`) when it is mostly null: the Purge's cascade
  looks each one up per deleted row. `libs/db/src/tests/schema.test.ts` fails on a new one without.
- Lists are keyset-paginated on a row's `id`: select `limit + 1` rows, compare with `keysetAfter` (a row-value
  compare against the cursor row in SQL, so no timestamp passes through JS), and cut the page with `slicePage`
  (`utils/query/pagination`). A cursor that matches no row gives an empty page.
- UTC-day ranges, day lists, zero-filling and the SQL day bound (`inDays`) come from `utils/time/utcDays`; a feature
  never redoes the day maths.
- A Model call's cost is summed only through `modules/modelCall/modelCall.spend.ts`: `operatorSpend` (and
  `operatorCostPerCall`) leave Own-key calls out, for the Spend allowance and the admin Overview, Usage and Runs;
  `messageCost` counts every call, for a Message's meta. Never write `sum(cost_usd)` in a query.
- A `from`/`to` filter is `inTimeRange`, and a search pattern comes from `containsPattern`, which escapes `%`, `_`
  and `\` (`utils/query`); never build `%${text}%` by hand.
- The server loads no chat history: the worker loads the last 20 Messages into a Direct reply's context.

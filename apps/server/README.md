# Nebula Chat server

The API: Fastify 5 with Drizzle on PostgreSQL. It owns sign-in and history, queues each reply for the [worker](../worker/AGENTS.md),
and streams the result to the browser. It makes no model calls and holds no provider keys.

[Getting started](../../docs/getting-started.md) runs it together with the worker and client. To start only the server, on
<http://localhost:3000>:

```bash
pnpm --filter @nebula-chat/server run dev
```

| Script           | What it does                     |
| ---------------- | -------------------------------- |
| `dev`            | Watch mode                       |
| `build`, `start` | Production build, and running it |
| `typecheck`      | Type check only                  |
| `test`           | Unit tests                       |

The database schema and migrations live in `libs/db`:

```bash
pnpm --filter @nebula-chat/db db:generate   # write a migration after a schema change
pnpm db:migrate                             # apply migrations
pnpm --filter @nebula-chat/db db:studio     # browse the data
```

- **API docs:** `/docs` and `/openapi.json`, on by default outside production.
- **Health:** `GET /health`.
- **Settings:** [`.env.example`](./.env.example) describes each one. The scripts load `apps/server/.env`; a variable already set in
  your shell wins.
- **Deploying:** [Self-hosting](../../docs/self-hosting.md).

Conventions are in [AGENTS.md](./AGENTS.md).

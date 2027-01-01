# Nebula Chat client

The web app: React 19 and Vite, with TanStack Router and Query, Zustand, and shadcn/ui on Tailwind.

Version 7 is the redesign: one raised sheet over a quiet canvas, with a new chat, Run card, Inspector, Settings, sign-in
pages and admin dashboard.

[Getting started](../../docs/getting-started.md) runs it together with the server and worker. To start only the client, on
<http://localhost:5173>:

```bash
pnpm --filter @nebula-chat/client run dev
```

| Script         | What it does                                          |
| -------------- | ----------------------------------------------------- |
| `dev`          | Vite dev server with hot reload                       |
| `build`        | Type check and production build, into `build/`        |
| `preview`      | Serve the production build                            |
| `typecheck`    | Type check only                                       |
| `test`         | Unit tests                                            |
| `generate:api` | Regenerate the API client from `openapi/openapi.yaml` |

`VITE_API_URL` in `apps/client/.env` is the API it talks to.

Conventions are in [AGENTS.md](./AGENTS.md), and how screens should look in [docs/design.md](../../docs/design.md).

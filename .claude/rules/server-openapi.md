---
paths:
  - 'apps/server/src/scripts/**'
  - 'apps/server/src/**/*.routes.ts'
  - 'apps/server/src/plugins/authGate/accessLevel.ts'
  - 'apps/server/src/plugins/openapi.plugin.ts'
  - 'apps/client/orval.config.ts'
  - 'openapi/**'
---

# OpenAPI Docs

OpenAPI documentation is generated dynamically by `@fastify/swagger` in dynamic mode, driven by
`fastify-zod-openapi`: its plugin is registered before `@fastify/swagger`, which takes
`fastifyZodOpenApiTransformers`. The document is OpenAPI 3.1 (the minimum `zod-openapi` renders), and
`servers` is always `/`. There is no separate registry or `*.openapi.ts` file. The `schema:` block on each
route is the single source of truth:

- `body`, `params`, `querystring` — Zod schemas for request validation and request docs
- `response` — a `jsonResponse(description, schema)` per status code the route itself answers (200, 400, 404, 429,
  a route-specific 403), for response serialization and response docs. The 401/403/500 its Access level implies
  come from `plugins/authGate/accessLevel.ts`, not from the route ([server-access](./server-access.md)).
  Never share one response object between routes: the generator emits `schema: {}` for an object it has already
  seen, so build a shared response from a function, as `accessErrors` does
- `description`, `summary`, `tags`, `operationId` — OpenAPI metadata, inline on the route

The generated spec is served at `/openapi.json`; Swagger UI at `/docs`. Both, and better-auth's `/api/auth/reference`, answer 404 unless `API_DOCS_ENABLED` is on (default: not in production); `@fastify/swagger` stays registered, so `generate:openapi` gives the same file either way.

To export the spec as static YAML for the Orval clients, run:

```bash
pnpm --filter @nebula-chat/server run generate:openapi  # writes openapi/openapi.yaml to repo root
```

The script (`src/scripts/generate-openapi.ts`) calls `buildApp()` → `app.ready()` → `app.swagger({ yaml: true })` and writes the result. It needs no environment (see [Commands](../../apps/server/AGENTS.md#commands)).

**Rule:** After every change to the backend, re-run this script to keep `openapi/openapi.yaml` in sync with the current API state. Always commit the updated `openapi/openapi.yaml` alongside backend changes.

**Rule (API client regeneration):** Whenever `openapi/openapi.yaml` changes — whether you edited the backend and regenerated it, or the file changed for any other reason — immediately regenerate both typed clients — the frontend's at `apps/client/src/libs/api/generated/` and the CLI's (`Operator` and `Admin` tags) — then typecheck both to surface broken call sites:

```bash
pnpm --filter @nebula-chat/client run generate:api
pnpm --filter @nebula-chat/cli run generate:api
```

The generator is Orval, configured at `apps/client/orval.config.ts`, driven by
`openapi/openapi.yaml`, and using the axios mutator at `apps/client/src/libs/api/client.ts`.
Regenerated files in `apps/client/src/libs/api/generated/` must be committed in the same PR as the
backend/OpenAPI change — never ship an API change with a stale client. Do not hand-edit anything under
`apps/client/src/libs/api/generated/`; always regenerate.

Orval names a tag's folder in kebab-case whatever the tag's spelling, so the client's `profile-image/` and `own-keys/` don't
match the server modules `profileImage` and `ownKey`. Keep the hyphens: no Orval option changes them, and a rename step would be ours to maintain.

The Swagger config, its tag list, Swagger UI and `/openapi.json` live in `plugins/openapi.plugin.ts`, not in `app.ts`.
Every route tag is declared in that plugin's tag list: boot fails (and so does `generate:openapi`) on a route tagged
with a name it does not declare, so a new tag is one row there.

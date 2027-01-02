---
paths:
  - 'libs/*/package.json'
  - 'libs/*/src/index.ts'
  - 'apps/*/package.json'
  - '.dependency-cruiser.cjs'
---

# Which lib may import which

A lib imports only from the layers under its own, lowest first:

1. `errors`: the error envelope and classes.
2. `contracts`: the values processes agree on.
3. `otel`: logging and tracing.
4. `db` and `redis`: one store each; neither imports the other.
5. `auth`: better-auth over both stores.

- **The client and the CLI use only `contracts` and `errors`.** They reach everything else over the HTTP API.
- **The worker never uses `auth`.** Only the server signs Users in; a job carries their ids.
- **Adding a workspace dependency to a `package.json` is a layering decision.** `pnpm deps:check` fails on an import that
  points up (`LIB_LAYERS`, `client-cli-libs` and `worker-not-auth` in `.dependency-cruiser.cjs`).
- A new lib takes its place in `LIB_LAYERS` and in the list above.

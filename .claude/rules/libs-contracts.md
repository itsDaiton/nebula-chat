---
paths:
  - 'libs/contracts/**'
  - 'libs/db/src/schema.ts'
  - 'libs/db/src/oneOf.ts'
---

# Cross-process vocabularies

`@nebula-chat/contracts` owns every value two processes must agree on. Apps and libs import it; none re-spells it.

- **One owner per value.** A role, status, phase, provider, limit, error code, job name or job option that more than
  one process reads is defined once in `libs/contracts/src` (`roles`, `statuses`, `limits`, `authCodes`, `runJob`).
  A copy in the client, CLI, server, worker or another lib is a bug, even when the two spellings agree today.
- **db builds from contracts.** A column's `enum` is the contracts tuple, and its check constraint is
  `oneOf(column, TUPLE)` from `libs/db/src/oneOf.ts`, never a hand-written `in ('a', 'b')`: a new value then cannot
  pass typecheck and fail at insert. After a schema change `db:generate` must produce no migration unless the schema
  itself changed.
- **A subset is derived, not retyped.** The statuses a Run ends in are `RUN_END_STATUSES`, a log attribute's values are
  `Exclude<…>` or a union with it, never a second list.
- **A value stays where its meaning is.** Contracts holds no logic beyond a value's own format (a ban notice, the Run
  job options) and pure rules over the model catalog (`estimateCost`, `resolveParameters`); behaviour that uses a value lives with its app. Never alias `@nebula-chat/*` to `libs/*/src`.
- **The client and CLI import it too.** They read limits, provider lists and auth codes from contracts, so a change
  here is one edit and the compiler finds every consumer. Contracts is `sideEffects: false` so the client bundle keeps
  only what it uses.

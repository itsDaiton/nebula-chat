---
paths:
  - 'apps/server/src/modules/**'
  - '.dependency-cruiser.cjs'
---

# Modules and feature folders

The six layers and their order are in [apps/server/AGENTS.md → Module Pattern](../../apps/server/AGENTS.md#module-pattern).
This rule says where a file goes once a module grows.

- **One module, one surface.** A module that serves several independent surfaces splits into feature folders,
  `modules/<module>/<feature>/<feature>.<layer>.ts`, each a full 6-layer module with its own `tests/`.
  `modules/admin` is the reference: `admins`, `users`, `moderation`, `sessions`, `runs`, `overview`,
  `logLevels`, `operations`, `usage`.
- **The module's `<module>.routes.ts` only composes.** It registers each feature's routes in spec order under
  the module prefix (`admin.routes.ts` under `/api/admin`); it holds no route of its own.
- **A feature's helpers sit beside its layers** as `<feature>.<job>.ts` (`users.status.ts`,
  `sessions.columns.ts`, `moderation.betterAuthAdmin.ts`), not in a shared grab-bag.
- **Features share vocabulary, not behaviour.** A feature may import another feature's types, validation and
  helpers: the feature that owns a concept owns its vocabulary (`users.status.ts` owns User status, in TS and
  SQL). It never imports another feature's repository, service, controller or routes; a dependency rule fails
  the build when it does. A query two features need lives with the feature that owns the data.
- **`shared/` holds only what two or more features use** (`modules/admin` has none today). Code one feature uses
  stays in that feature, and moves to `shared/` the day a second feature needs it, never as a copy.
- **A new feature is a new folder.** Add its six layers and `tests/`, then one `register` line in the module's
  routes file. Editing another feature's files to add yours means the split is wrong.
- **A per-User hourly cap comes from `utils/perUserLimit.hook.ts`.** The module declares `perUserLimit({ key, limit, action, subject })`
  in its `<module>.hook.ts` and lists it in `onRequest` after its gate; a module never writes its own Redis counter hook.
- **A route hook is `<what>Hook`, in the module's `<module>.hook.ts`,** typed as the async handler of its phase
  (`onRequestAsyncHookHandler`, `preHandlerAsyncHookHandler`, with the route generics when it reads params or a
  body). Never inline in a routes file, never a callback-style `done` hook. A gate is an Access level, not a hook.
- **A service is an `xService` object** of named methods, even with one method, so a caller writes
  `messageAllowanceService.get(user)` and never renames an import.
- **A controller reads its request through typed route generics:** `FastifyRequest<{ Params: P; Body: B }>` with
  the `z.infer` types from `<module>.types.ts`, never `req.params as P`. A query type is `z.infer` of its schema,
  never hand-written in the controller.
- **A module's repository is private to it.** Another module (a chat send reading a Session, a Run or a User) calls
  that module's service, which may only forward: `sessionService.findOwned`, `runService.claimWaitingTx`,
  `userService.touchLastActive`. The `server-repository-module-private` dependency rule fails the build otherwise.
  What a module does for its own rows (the last-active write, a waiting-Run claim) lives in its service, not in the caller.
- **A reply's providers come from `replyProvidersOf`** (`ownKey.selection.ts`), for the allowance hook and the send alike.
- **A service that only forwards stays,** because the controller calls the service, never the repository. It
  forwards the whole validated query and repeats no default the schema or the repository already holds.
- **Names.** A helper file is `<module>.<job>.ts` (`ownKey.crypto.ts`, `profileImage.processing.ts`), and a hook file is
  `<module>.hook.ts`; nothing else carries a suffix. A schema is `<verb><Entity>Schema` for a body, `list<Entities>QuerySchema` for a
  list's query and `<entity>IdParamsSchema` for its params, each with a `z.infer` type in `<module>.types.ts` (`ListSessionsQuery`,
  `SessionIdParams`). A controller handler is the bare verb (`get`, `list`, `create`), with the noun only where one controller serves
  several (`listUsers`, `getUser`); a list is `list`, never `getAll`, and every handler ends `reply.status(n).send(...)`.
  A list's sort order is a parameter, never inferred from whether a filter was passed.
- **A feature that can be switched off** (Own key storage, Profile image uploads) is turned away by an `onRequest` hook
  (`<feature>EnabledHook`) built on one exported `…OffError()` (a `NotFoundError`); the service's `require…` guard throws the same error.
- **A SQL fragment or conditional filter two repositories need** comes from `utils/query` (`whenDefined`, `rowsOf`), never a local copy.
- **A missing row is `orNotFound(row, 'Entity', id)`** (`utils/orNotFound.ts`), not an `if (!row) throw` per method.
- **A logger a service or producer takes is `RequestLogger`** (`utils/requestLogger.ts`); no module aliases its own.
- **A User's ban, status and Admin eligibility come from `admin/users`** (`isBannedNow` and `statusFilters` in
  `users.status.ts`, `adminBlock` in `users.eligibility.ts`). Never test `user.banned` alone: a ban with a past
  `banExpires` is over. Callers map the result to their own error and wording.

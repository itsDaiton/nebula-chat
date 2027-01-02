---
paths:
  - 'apps/server/src/modules/**'
  - '.dependency-cruiser.cjs'
---

# Modules and feature folders

The five layers and their order are in [apps/server/AGENTS.md → Module Pattern](../../apps/server/AGENTS.md#module-pattern).
This rule says where a file goes once a module grows.

- **One module, one surface.** A module that serves several independent surfaces splits into feature folders,
  `modules/<module>/<feature>/<feature>.<layer>.ts`, each a full 5-layer module with its own `tests/`.
  `modules/admin` is the reference: `admins`, `users`, `moderation`, `sessions`, `runs`, `overview`,
  `operations`, `usage`.
- **The module's `<module>.routes.ts` only composes.** It registers each feature's routes in spec order under
  the module prefix (`admin.routes.ts` under `/api/admin`); it holds no route of its own.
- **A feature's helpers sit beside its layers** as `<feature>.<job>.ts` (`users.status.ts`,
  `sessions.columns.ts`, `moderation.auth.ts`), not in a shared grab-bag.
- **Features share vocabulary, not behaviour.** A feature may import another feature's types, validation and
  helpers: the feature that owns a concept owns its vocabulary (`users.status.ts` owns User status, in TS and
  SQL). It never imports another feature's repository, service or routes; a dependency rule fails
  the build when it does. A query two features need lives with the feature that owns the data.
- **`shared/` holds only what two or more features use** (`modules/admin` has none today). Code one feature uses
  stays in that feature, and moves to `shared/` the day a second feature needs it, never as a copy.
- **A new feature is a new folder.** Add its five layers and `tests/`, then one `register` line in the module's
  routes file. Editing another feature's files to add yours means the split is wrong.
- **A per-User hourly cap comes from `utils/http/userLimit.hook.ts`.** The module declares `perUserLimit({ key, limit, action, subject })`
  in its `<module>.hook.ts` and lists it in `onRequest` after its gate; a module never writes its own Redis counter hook.
- **A route hook is `<what>Hook`, in the module's `<module>.hook.ts`,** typed as the async handler of its phase
  (`onRequestAsyncHookHandler`, `preHandlerAsyncHookHandler`, with the route generics when it reads params or a
  body). Never inline in a routes file, never a callback-style `done` hook. A gate is an Access level, not a hook.
- **A service is an `xService` object** of named methods, even with one method, so a caller writes
  `messageAllowanceService.get(user)` and never renames an import.
- **A handler is written in its route** ([ADR-0042](../../docs/adr/0042-handlers-live-in-their-route.md)), so `req.params`, `req.query`,
  `req.body` and the reply are typed by that route's own Zod schemas. Never annotate a handler's `req`, never cast what it reads, and
  never move a handler to a file of its own: logic worth moving belongs in the service.
- **A module's repository is private to it.** Another module (a chat send reading a Session, a Run or a User) calls
  that module's service, which may only forward: `sessionService.findOwned`, `runService.claimWaitingTx`,
  `userService.touchLastActive`. The `server-repository-module-private` dependency rule fails the build otherwise.
  What a module does for its own rows (the last-active write, a waiting-Run claim) lives in its service, not in the caller.
- **A reply's providers come from `replyProvidersOf`** (`ownKey.selection.ts`), for the allowance hook and the send alike.
- **A service that only forwards stays,** because the handler calls the service, never the repository. It
  forwards the whole validated query and repeats no default the schema or the repository already holds.
- **Names.** A helper file is `<module>.<job>.ts` (`ownKey.crypto.ts`), and a hook file is
  `<module>.hook.ts`; nothing else carries a suffix. Related files that would need a longer name share a subfolder named
  for what they do, and drop the module's name (`chat/allowance/spend.service.ts`, `profileImage/files/files.processing.ts`). A schema is `<verb><Entity>Schema` for a body, `list<Entities>QuerySchema` for a
  list's query and `<entity>IdParamsSchema` for its params, each with a `z.infer` type in `<module>.types.ts` (`ListSessionsQuery`,
  `SessionIdParams`), exported only once something imports it. Every handler ends `reply.status(n).send(...)`.
  A list's sort order is a parameter, never inferred from whether a filter was passed.
- **A feature that can be switched off** (Own key storage, Profile image uploads) is turned away by an `onRequest` hook
  (`<feature>EnabledHook`) built on one exported `…OffError()` (a `NotFoundError`); the service's `require…` guard throws the same error.
- **A SQL fragment or conditional filter two repositories need** comes from `utils/query` (`whenDefined`, `rowsOf`), never a local copy.
- **A missing row is `orNotFound(row, 'Entity', id)`** (`utils/orNotFound.ts`), not an `if (!row) throw` per method.
- **A logger a service or producer takes is `RequestLogger`** (`utils/http/requestLogger.ts`); no module aliases its own.
- **A User's ban, status and Admin eligibility come from `admin/users`** (`isBannedNow` and `statusFilters` in
  `users.status.ts`, `adminBlock` in `users.eligibility.ts`). Never test `user.banned` alone: a ban with a past
  `banExpires` is over. Callers map the result to their own error and wording.

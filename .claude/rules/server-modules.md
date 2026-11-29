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
- **A per-User hourly cap comes from `utils/perUserLimit.hook.ts`.** A route declares `perUserLimit({ key, limit, action, subject })`
  in its routes file and lists it in `onRequest` after its gate; a module never writes its own Redis counter hook.
- **A User's ban, status and Admin eligibility come from `admin/users`** (`isBannedNow` and `statusFilters` in
  `users.status.ts`, `adminBlock` in `users.eligibility.ts`). Never test `user.banned` alone: a ban with a past
  `banExpires` is over. Callers map the result to their own error and wording.

---
paths:
  - 'apps/cli/src/**'
  - 'apps/cli/orval.config.ts'
---

# CLI commands

- **Errors:** read a response through `parseErrorEnvelope` from `@nebula-chat/errors` and decide on `envelope.error`, never on message text or a bare status. The one exception is a framework 404, told from a resource's own by `ERROR_MESSAGE.NotFound` (`isResourceNotFound`), because both carry the `NotFound` code.
  Every command turns a response into an exit through `api/errors.ts` (`responseError`, `operatorError`, `adminError`).
- **Targets:** build an `ApiTarget` with `targetFor` in `api/target.ts`; operator and admin routes take `operatorTarget` / `adminTarget` from the same file. Never write a target literal.
- **Private files:** config and credentials are read and written through `files/privateJson.ts`; a new file under the config directory does the same.
- **Output:** a command prints through `ctx.print`; text helpers shared by commands (`capitalize`, `timeLeft`) live in `output/format.ts`.
- **Generated client:** `orval.config.ts` lists the `operationIds` the CLI calls. Add the id there when a command calls a new operation, then `pnpm --filter @nebula-chat/cli run generate:api`.
- **Argument errors:** an argument parser throws commander's `InvalidArgumentError`; `UsageError` is for a check inside an action.

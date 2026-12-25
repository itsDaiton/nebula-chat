---
paths:
  - 'apps/server/src/errors/**'
  - 'apps/server/src/**/*.service.ts'
  - 'libs/errors/**'
  - 'apps/cli/src/api/**'
  - 'apps/cli/src/commands/**'
  - 'apps/worker/src/**/executeRun.ts'
---

# Error Handling

The error vocabulary lives in the shared **`@nebula-chat/errors`** lib (`libs/errors`), which both apps
import — see [ADR-0011](../../docs/adr/0011-shared-errors-lib-and-typed-envelope.md). Throw the `AppError`
subclass that matches the situation, imported from `@nebula-chat/errors`:

| Class                          | HTTP status | Code (`error`)            | When to use                                 |
| ------------------------------ | ----------- | ------------------------- | ------------------------------------------- |
| `BadRequestError`              | 400         | `BadRequest`              | Invalid input not caught by Zod             |
| `ValidationError`              | 400         | `Validation`              | Data that breaks a rule (Zod, DB checks)    |
| `InvalidParameterError`        | 400         | `InvalidParameter`        | A Parameter the Model or User may not use   |
| `UnauthorizedError`            | 401         | `Unauthorized`            | Not authenticated                           |
| `ForbiddenError`               | 403         | `Forbidden`               | Authenticated but not allowed               |
| `MessageAllowanceReachedError` | 403         | `MessageAllowanceReached` | A Guest has spent their message allowance   |
| `TwoFactorRequiredError`       | 403         | `TwoFactorRequired`       | An Admin's auth session lacks two-factor    |
| `NotFoundError`                | 404         | `NotFound`                | Resource not found by ID                    |
| `ConflictError`                | 409         | `Conflict`                | The data clashes with an existing record    |
| `LastAdminError`               | 409         | `LastAdmin`               | Demoting or banning the only Admin left     |
| `NotEligibleForAdminError`     | 409         | `NotEligibleForAdmin`     | A Guest, unverified or banned user as Admin |
| `ModelNotAllowedError`         | 403         | `ModelNotAllowed`         | A Metered user sends on a Premium model     |
| `ModelRetiredError`            | 410         | `ModelRetired`            | A send names or would call a Retired model  |
| `PayloadTooLargeError`         | 413         | `PayloadTooLarge`         | Message exceeds token limit                 |
| `TooManyRequestsError`         | 429         | `TooManyRequests`         | A rate limit was hit                        |
| `ServiceUnavailableError`      | 503         | `Unavailable`             | Redis did not answer a read that needs it   |
| `MissingConfigurationError`    | 500         | `Internal`                | Required env var not set                    |

The code decides the status: `ERROR_CODES` (`libs/errors/src/errorCodes.ts`) holds each code's status and fixed message, and the enum, `ERROR_STATUS` and `ERROR_MESSAGE` derive from it, so they cannot disagree.

Throw from the service layer; the `errorHandler` exported from `errors/error.handler.ts` and registered in
`buildApp()` catches everything and answers with the shared **error envelope**:

```json
{ "success": false, "error": "NotFound", "message": "Session ... not found" }
```

- An `AppError` builds its own envelope with `toEnvelope()`. Never write an envelope literal by hand.
- `error` is a closed union (`ErrorCode`), not a free string. `Internal` is the escape hatch for anything
  unclassified, and its message is always the generic `GENERIC_ERROR_MESSAGE`. A raw message reaches the
  client only from a non-`Internal` `AppError` we wrote. A Zod or Fastify message never does: the handler
  answers it with the code's fixed `ERROR_MESSAGE` and logs the original as `http.request.rejected` (`warn`).
- The envelope is flat: `{ success: false, error, message }` for every code. A case the client must tell apart
  gets its own code rather than extra fields, like `MessageAllowanceReached` (a 403, like `Forbidden`).
- The handler turns everything it catches into an `AppError`: Zod validation failures (fixed `Validation` message), Postgres constraint
  codes, and framework errors (classified by their status, fixed message per code). A framework error keeps its own status (415, 503); a 503, such as an under-pressure shed, reads as `Unavailable`.
- The reply stream relay hijacks its reply once the owner check has passed, so nothing after that reaches
  `errorHandler`. A reply's own failure arrives from the worker as an `error` event already carrying the
  envelope; a Redis failure mid-relay is written as an `error` event with the `Internal` envelope, then `end`.
- The `/api/auth/*` catch-all hijacks its reply too. A throw from better-auth's handler is logged through
  `logRequestFailed` and answered `500` `Internal` on `reply.raw`; once headers are out, the connection is
  dropped instead.
- To add a code, add one row to `ERROR_CODES` (status and message) and, for a class worth naming, an `AppError` subclass.
  Then regenerate the OpenAPI spec and the Orval clients.
- A caller decides on the code, never on message text or a bare HTTP status. The CLI reads a response through
  `parseErrorEnvelope`; a framework 404 is the one case it tells apart by `ERROR_MESSAGE.NotFound`, because it shares the
  `NotFound` code with a resource's own 404.
- A cause chain is walked with `causeChain` from `@nebula-chat/errors` (cycle-safe, depth-capped, AggregateError members
  included), never with a hand-written loop.

Never return raw error objects to the client. Throw from the service, not the handler, and let the global handler answer.
ESLint rejects `new …Error(err.message)` (a caught error's message into a client-facing error class).

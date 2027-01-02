---
paths:
  - 'apps/server/src/modules/chat/**'
  - 'apps/server/src/modules/stream/**'
  - 'libs/contracts/**'
---

# Sending a Message and streaming its reply

The server does no LLM work and holds no LLM keys (ADR-0013): it persists the user's Message, enqueues the
reply for the worker, and relays the reply stream (ADR-0014). Specifics worth knowing:

- `POST /api/sessions/:sessionId/messages` answers `202 { messageId, streamId }`. Its chain is rate limit
  (10/60 s per IP) → the `user` gate (onRequest, before the body) → body validation → `allowance/messages/hook.ts`
  (403 `MessageAllowanceReached` before anything is persisted) → `chatService.sendMessage`.
- `sendMessage` holds the Message to **2 000** prompt tokens (413), persists it in a transaction, records the
  stream owner in Redis, enqueues IDs and a Direct reply's Parameters, never Message content (checked against `@nebula-chat/contracts`), and pings the worker's
  `/health` unawaited. Once the job is enqueued it publishes `reply.changed` over the Live channel. Limits and prices are in the model catalog in `@nebula-chat/contracts` (ADR-0030).
- `regenerateMessageId` reopens the latest user Message (`messageService.reopenPromptTx`): its old reply is deleted, no Message is
  stored and its `regenerations` grows by one, which the Message allowance counts. Both allowance hooks still run, and an id or
  text other than that Message's, or an answer to a waiting Run, is stored as usual.
- At enqueue `sendMessage` adds `keyRefs` (a stored Own key's id per provider) for each provider the reply calls where the
  User has a `valid` key (`ownKey/selection.ts`); a Direct reply's provider is its Model's, a Run's is `RUN_PROVIDERS`.
  The Spend allowance hook asks the same function, so a reply is exempt exactly when every provider it calls has a `valid` key.
- A mock reply (`mockSessionService.isMockReply`, ADR-0046) carries no `keyRefs` and is exempt from the Spend allowance, as it costs nothing. A Message to a
  Mock Session while `MOCK_MODE` is `off` is refused with 409 `Conflict`.
- The catalog is served as `GET /api/models` (any session, cached privately for an hour) with its `version` and `hash`, and `modelIdSchema` derives from it,
  so a Session can only be bound to a Model in the catalog (400 `Validation` otherwise). A Retired model (`retired` in the
  catalog) is refused with 410 `ModelRetired` when a send would bind the Session to it or a Direct reply would call it;
  a Run calls only its Agents' Models, so a Run Session left on one still takes sends. A Premium model (`premium`) is likewise refused
  with 403 `ModelNotAllowed` to a Metered user (`isMetered`, shared with the Message allowance) on the same two paths.
- A Direct send carries the Session's Parameters (ADR-0041). `parametersForReply` (`chat/parameters.ts`) checks them with the contracts'
  `resolveParameters` before anything is stored: a refused one is 400 `InvalidParameter`, and a Metered user is capped at effort `medium`.
  The Session keeps what was asked, so an unset Parameter follows its Model's default (none sent means none set), and the job carries
  what it resolved to. A Run send ignores them.
- `GET /api/streams/:streamId` checks the owner (another User's stream is a 404), hijacks the reply and
  relays the stream as SSE with `id` = the entry id, a `: keep-alive` comment per idle 15 s, ending after `end`.
- `GET /api/chat/message-allowance` is a plain read that shares `getMessageAllowance` with the hook.
- A Message sent to a Session with a `waiting` Run is that Run's answer, whatever its `mode`: `claimWaitingTx` moves
  the Run to `queued` in the same transaction that saves the Message (linked by `runId`), so it and the worker's
  timeout job settle it once. The timeout job of the Run's current question (its latest assistant Message) is removed
  and a resume job enqueued. Cancelling the last stream of a waiting Run (or Archive, Ban) raises the Run's cancel flag
  and promotes its current question's timeout job.
- A Run that failed, or was cancelled before it wrote anything, saves no assistant Message, so the Message reads name it on its
  prompt: `unansweredRunId` is the prompt's newest Run (or the one it answered) once that Run ended with no later Message.
- SSE events are `ReplyStreamEvent` in `@nebula-chat/contracts`: `token`, `usage`, `error` (the error
  envelope), the Run events (`step-started`, `step-finished`, `run-finished`, and `run-waiting` when a Run
  pauses on a Clarifying question, after which the stream ends), and `end` (always last). An entry the server cannot parse is skipped, so the contract can grow.

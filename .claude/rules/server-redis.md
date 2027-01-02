---
paths:
  - 'apps/server/src/redis.ts'
  - 'apps/server/src/modules/stream/**'
  - 'apps/server/src/modules/live/**'
  - 'apps/worker/src/redis.ts'
  - 'apps/worker/src/live/**'
  - 'apps/worker/src/replies/replyStream.ts'
  - 'apps/server/src/queue/**'
  - 'apps/server/src/plugins/redis.plugin.ts'
  - 'libs/redis/**'
---

# Redis

Redis access is provided by the **`@nebula-chat/redis`** lib, registered by
`plugins/redis.plugin.ts` and reached through `@server/redis` (`src/redis.ts`). See
[ADR-0009](../../docs/adr/0009-nebula-chat-redis-lib.md). The server uses it for:

- **better-auth's secondary storage** (`authStore`, ADR-0010) and **worker presence** (`pubsub`, ADR-0044): every worker subscribes to `WORKER_PRESENCE_CHANNEL`, and Operations counts the subscribers.
- **The Live channel** (`pubsub`, ADR-0040): `liveService.publish`, and the worker's `publishLiveEvent`, send on the User's `liveChannel`, in the lib's `LiveMessage` envelope, and
  each instance's hub (`modules/live/live.hub.ts`) listens while it holds one of that User's sockets. Only the envelope's `event` reaches a browser;
  `liveService.revoke` sends `revoked`, on which the hub closes the User's sockets.
- **Reply streams** (`replyStreams`, ADR-0014): the lib owns the whole protocol, both halves, and every key it uses
  (`stream`, `stream-ended`, `stream-cancel`, `run-cancel`, `stream-owner`, `session-stream`). No app builds a key or
  a flag by hand; the worker appends, ends and polls through `redis.replyStreams`, the server through
  `modules/stream/stream.repository.ts`, which only adds the server's TTL env. Another module reaches it through
  `streamService` (`register`, `findActive`, `findLast`, `requestRunCancel`), never the repository.
  - The relay tails a stream over a dedicated connection (`open`), since a blocking `XREAD` ties its connection up.
  - **Stream owners** (`saveOwner` / `findOwner`) record who may read a stream, 24-hour TTL. The assistant Message only
    exists once the worker finishes it, so the owner check cannot go through Postgres.
  - **Resume and cancel** (NEB-355): `saveActive` / `findActive` keep each Session's in-flight reply for
    `GET /api/sessions/:id`'s `activeStreamId`; `isExpired` reads the worker's ended flag against the stream's existence,
    so an expired stream 404s while a queued one waits; `requestCancel` raises the stream's cancel flag for the worker.
  - Event-typed helpers (`endStream`, `watchForCancel`, `createEventQueue`) stay in the worker's `replies/replyStream.ts`:
    the lib knows payload strings, not `@nebula-chat/contracts` events.
- **The job queues** (`src/queue/`): `queues.ts` builds each BullMQ `Queue` on `redis.dedicatedConnection()` on
  first use, so nothing that only builds the app (the OpenAPI script, route tests) opens a connection. One file
  per producer (`directReply`, `run`, `ownKeyValidation`, `clarifyingQuestionTimeout`) validates its payload and
  publishes through `publish.ts`; `workerPing.ts` wakes a sleeping worker. A new producer is a new file there, and
  a queue Operations should show joins `PRODUCED_QUEUES` (`producedQueues.ts`). The admin Operations feature reads
  those queues itself (`admin/operations/operations.repository.ts`: counts and the latest failed jobs, allowlisted
  to id, time, attempts, error and Run id), so the queue folder never shapes an admin response. Its dedicated
  connection waits out an outage, so the admin service cuts the read off at a deadline and answers `Unavailable`.

The connection is lazy with no offline queue, so a command sent before it is ready is rejected. Every lib primitive
therefore opens it itself (`afterConnect` in `libs/redis/src/connection/connector.ts`), and an app never writes `await redis.connect()` or
a raw `redis.connection` command before one. `server.ts` still calls `redis.connect()` at startup without awaiting it
(a failure logs `redis.connect.failed` while ioredis keeps retrying).

**The response cache is off.** The server's cache hooks were removed with the move to the worker
(ADR-0013); caching Direct replies comes back in the worker through the `cache` primitive.

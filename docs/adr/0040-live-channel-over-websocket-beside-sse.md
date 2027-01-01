# ADR-0040: A WebSocket Live channel tells each tab what changed, beside SSE for replies

- **Status:** Accepted
- **Date:** 2026-12-15
- **Deciders:** @itsDaiton
- **Related:** [ADR-0014](./0014-redis-streams-delivery-and-split-send-stream-api.md) (replies over SSE from Redis Streams),
  [ADR-0034](./0034-reading-log-levels-from-every-instance.md) (pub/sub to every instance),
  [ADR-0036](./0036-every-route-declares-its-access-level.md) (access levels)

## Context

A tab only learns that a User's things changed elsewhere when it refetches. Other tabs and devices don't see Session
changes, a second tab can't tell a reply started, and Own key validation is polled every 3 s. Replies already reach
the browser over SSE, resumable from a Redis Stream (ADR-0014), and that transport works.

## Decision

1. **A Live channel per open tab**, as a WebSocket on the API server (`@fastify/websocket`, the browser's own `WebSocket`).
   It never carries Streaming tokens: replies stay on SSE. Every User with an auth session gets one, Guests included.
2. **Thin events, server to client only.** `session.changed {sessionId}`, `reply.changed {sessionId}` and
   `ownKey.changed` name the thing that changed; the client invalidates the matching query and refetches over HTTP.
   A tab receives all of its User's events and subscribes to nothing. The message union lives in `@nebula-chat/contracts`,
   outside OpenAPI.
3. **At-most-once fan-out over Redis pub/sub**, one `live:<userId>` channel, subscribed by an instance while it holds
   one of that User's sockets. A lost event is repaired by a **resync**: every reconnect invalidates all
   Live-channel-backed queries.
4. **Auth at the handshake only**: the Better Auth cookie plus an `Origin` allowlist check. Ban, Account deletion and
   Sign out everywhere publish an internal revoke that closes the User's sockets with 4401 (no reconnect); every
   socket is closed with 4000 after an hour so the next handshake re-checks auth.
5. **Liveness**: protocol ping every 30 s, a missed pong terminates; the client reconnects with jittered backoff.

## Alternatives considered

- **Move replies to the WebSocket.** Rejected: one-way token streams are what SSE is for, and ADR-0014's resume would have to be rebuilt.
- **SSE for the Live channel too.** Viable, since the shipped channel is server-to-client only; WebSocket was chosen to give the app a two-way channel and the team hands-on experience with it.
- **Redis Streams with replay.** Rejected: every event can be refetched, so the resync is cheaper than offsets per User.
- **Socket.IO.** Rejected: its own protocol on top of WebSocket, with a client that can't talk to a plain WebSocket server.

## Consequences

- Own key polling is deleted; a pending key is refreshed by its event or the next reconnect.
- Two realtime transports: one per kind of traffic. The upgrade route is rate limited and caps a User at 10 sockets per server instance (`docs/rate-limits.md`).
- An 11th socket closes the User's oldest with 4008, and that tab reconnects only when it is next visible, so evicted tabs can't evict each other in a loop.

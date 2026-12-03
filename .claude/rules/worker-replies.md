---
paths:
  - 'apps/worker/src/directReplies/**'
  - 'apps/worker/src/runs/**'
  - 'apps/worker/src/replies/**'
---

# Replies

- A Direct reply and a Run end their reply the same way: a failure through `failReply`, a stop through `cancelReply` (`replies/replyOutcome.ts`). Neither writes its own `error`/`end` events, its own `chat.stream.end.failed` warning or its own duration format; `durationOf` makes both the `nebula.duration_ms` figure and the `1.2 s` text.
- `cancelReply` runs the runner's `finish` (keep what was produced), then ends the stream `cancelled`; if `finish` throws the reply fails through the same path, so the stream always ends.
- The terminal event and the cancel poll live in `replies/replyStream.ts` (`endStream`, `watchForCancel`), and a runner appends its events in order through `createEventQueue`, never its own promise chain. A runner imports them from there, never from the other runner (dependency rule `worker-runners-independent`).
- A reply's `chat.*.completed` summary comes from one attributes function per runner, so the cache replay and the live reply carry the same fields.
- A reply's history and triggering Message come from `loadConversation` (`messages/loadConversation.ts`); neither runner queries Messages or keeps its own history limit.

---
paths:
  - 'apps/worker/src/directReplies/**'
  - 'apps/worker/src/runs/**'
  - 'apps/worker/src/replies/**'
---

# Replies

- A Direct reply and a Run share one lifecycle, `executeReply` (`replies/executeReply.ts`): it owns the abort signal, the cancel poll, the ordered events, the terminal event, the `chat.stream.end.failed` warning and how a reply is stopped, retried or failed. A runner hands it a `ReplySpec` (what differs) and a `produce` callback (what it makes), and never catches to end a reply itself.
- A stop keeps what was produced through the spec, then ends the stream `cancelled`; if that save throws the reply fails through the same path, so the stream always ends. `context.complete` stamps the duration on both the `nebula.duration_ms` figure and the `1.2 s` text.
- The terminal event and the cancel poll live in `replies/replyStream.ts` (`endStream`, `watchForCancel`), called by `executeReply` alone. One runner never imports the other (dependency rule `worker-runners-independent`).
- A reply's `chat.*.completed` summary comes from one attributes function per runner, so the cache replay and the live reply carry the same fields.
- A reply's history and triggering Message come from `loadConversation` (`messages/loadConversation.ts`); neither runner queries Messages or keeps its own history limit.

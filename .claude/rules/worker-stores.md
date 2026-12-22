---
paths:
  - 'apps/worker/src/**/*Repository.ts'
  - 'apps/worker/src/**/*Store.ts'
  - 'apps/worker/src/modelCalls/modelCallLedger.ts'
---

# Stores and repositories

- Each store has one port file: `messageStore`, `directReplyStore`, `runStore`, `stepStore`, `waitingRunStore`, `purgeStore`, `ownKeyStore`, `modelCallLedger`. It holds the port type and the types its methods use, nothing else. The reply stream port (`ReplyStreamWriter`) is shared by both runners and sits in `replies/replyStream.ts`.
- A runner depends on its port, never on the Drizzle repository; `worker.ts` and `boot/` are the only places that wire the two.
- A repository implements exactly one port, one repository per file, and imports only its port, `@worker/db` and libs (and a shared repository it spreads, such as `messageRepository`). It never imports a runner (dependency rule `worker-repository-implements-a-port`).
- Reading history and writing the assistant Message is one port, `MessageStore`, with one Drizzle `messageRepository`; `DirectReplyStore` and `RunStore` extend it and their repositories spread it. `loadConversation` is the only history loader.
- The Model call ledger has one writer, `recordModelCall` (`recordModelCall.ts`). It records completed and failed calls alike; a Direct reply passes `save`, which stores the Message first so the row can link it, and the row is written unlinked when that save throws.

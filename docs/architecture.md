# Architecture

The pieces and the two flows that cross processes. Inside one app, read the code: its layers, imports and route access are
enforced, not described. Sign-in: [auth.md](./auth.md). Logs and traces: [logging.md](./logging.md). Terms:
[GLOSSARY.md](../GLOSSARY.md).

## System context

```mermaid
flowchart LR
  browser([Browser])
  operator([Operator<br/>nebula CLI])

  subgraph render[Render]
    client["Client SPA<br/>apps/client · static site"]
    server["Server API<br/>apps/server · web service"]
    worker["Worker<br/>apps/worker · web service"]
  end

  subgraph data[Data]
    pg[("Postgres<br/>Supabase")]
    redis[(Redis)]
    storage[("Supabase Storage<br/>Profile images")]
  end

  subgraph vendors[Third parties]
    llm["OpenAI / Anthropic"]
    resend[Resend]
    oauth["Google / GitHub OAuth"]
    grafana["Grafana Cloud<br/>Loki · Tempo"]
  end

  browser -->|loads| client
  browser -->|"/api/* and SSE<br/>auth cookie"| server
  browser <-->|social sign-in redirect| oauth
  operator -->|"/api/internal/*<br/>bearer token"| server
  server --> pg
  server <--> redis
  server -->|upload, delete| storage
  server -->|verification and reset email| resend
  server <-->|code exchange| oauth
  server -.->|"GET /health wake-up"| worker
  browser -.->|"GET /health wake-up"| worker
  worker --> pg
  worker <--> redis
  worker -->|model call| llm
  server -.->|OTLP logs and traces| grafana
  worker -.->|OTLP logs and traces| grafana
```

- **The server** is the only thing a browser or the CLI talks to. It holds no LLM keys.
- **The worker** owns every model call ([ADR-0013](./adr/0013-worker-app-owns-all-llm-execution.md)) and takes jobs off Redis, not
  HTTP. Its `/health` route exists because Render's free plan puts a web service to sleep. The browser's ping wakes it; the
  server's ping on enqueue is a backup, since Render's edge can answer that one with a bot challenge.
- **The HTTP contract** is the server's Zod route schemas ([ADR-0018](./adr/0018-fastify-zod-openapi-named-schemas-env-free-spec.md)):
  `pnpm generate:api` derives `openapi/openapi.yaml` and both clients from them.
- **`session` is a sign-in, `sessions` are chat Sessions.** An assistant Message's `id` is its reply's `streamId`.

## Redis keyspace

| Key or channel                             | Written by  | Read by      | Lifetime                    | Purpose                                                                           |
| ------------------------------------------ | ----------- | ------------ | --------------------------- | --------------------------------------------------------------------------------- |
| `auth:*`                                   | better-auth | better-auth  | set by better-auth          | Sign-in sessions, verification tokens, auth rate-limit counters                   |
| `auth:profile-image-uploads:<userId>`      | server      | server       | 1 hour window               | Profile image upload limit                                                        |
| BullMQ queue `direct-replies`              | server      | worker       | last 1000 kept              | Direct reply jobs, IDs only (`@nebula-chat/contracts`)                            |
| BullMQ queue `clarifying-question-timeout` | worker      | worker       | removed when it completes   | One delayed job per Clarifying question (Run, question IDs); fires on no answer   |
| BullMQ queue `runs`                        | server      | worker       | last 1000 kept              | Run jobs, IDs only (`@nebula-chat/contracts`)                                     |
| `stream:<streamId>` (Redis Stream)         | worker      | server       | 1 hour after the reply ends | One reply's events: tokens, usage, a Run's Step events and status, `error`, `end` |
| `stream-owner:<streamId>`                  | server      | server       | 24 hours                    | Who may read a reply stream; the assistant Message does not exist yet             |
| `session-stream:<sessionId>`               | server      | server       | 24 hours                    | The Session's latest reply stream, for a reloaded page to re-attach to            |
| `stream-ended:<streamId>`                  | worker      | server       | 24 hours                    | The stream has its terminal event: tells an expired stream from a queued one      |
| `stream-cancel:<streamId>`                 | server      | worker       | `STREAM_CANCEL_TTL_SECONDS` | The User asked to stop the reply                                                  |
| `worker-presence` (pub/sub)                | server      | every worker | message                     | Its subscriber count is how many workers are awake, for the Operations page       |

Production Redis bills per command, and an idle BullMQ worker keeps polling, so every worker waits 60 s per idle fetch and looks for
stalled jobs every 5 minutes ([ADR-0009](./adr/0009-nebula-chat-redis-lib.md)).

## Direct reply

Sending and reading are separate requests ([ADR-0014](./adr/0014-redis-streams-delivery-and-split-send-stream-api.md)).

```mermaid
sequenceDiagram
  autonumber
  participant C as Client<br/>useChatStream
  participant S as Server
  participant PG as Postgres
  participant R as Redis
  participant W as Worker
  participant L as LLM provider

  C->>S: POST /api/sessions/:sessionId/messages
  Note over S: rate limit · requireAuthentication ·<br/>messageAllowanceHook · spendAllowanceHook · 2,000-token check
  S->>PG: transaction: owner-scoped Session,<br/>Model rebind if changed, insert user Message
  S->>R: SET stream-owner:{streamId} = userId (24 h)
  S->>R: add job to direct-replies {userId, sessionId, messageId, streamId}
  S--)W: GET /health (wake-up, not awaited)
  S-->>C: 202 {messageId, streamId}

  par Worker produces the reply
    R->>W: job
    W->>PG: owner-scoped Session + last 20 Messages
    W->>L: stream the completion
    loop each token
      W->>R: XADD stream:{streamId} token
    end
    W->>R: XADD usage
    W->>PG: insert Model call (tokens, cost, outcome)
    W->>PG: insert assistant Message (id = streamId)
    W->>R: SET stream-ended:{streamId}, XADD end, then EXPIRE 1 h
  and Client reads it
    C->>S: GET /api/streams/:streamId (SSE, Last-Event-ID on a reconnect)
    S->>R: GET stream-owner:{streamId}, stream-ended + EXISTS stream
    alt unknown, expired or another User's
      S-->>C: 404 (the client shows the saved Message)
    else the caller's stream
      loop until end
        S->>R: XREAD BLOCK 15 s from Last-Event-ID, then the last entry id
        S-->>C: SSE id + event + data, or a keep-alive comment
      end
    end
  end
```

What the code relies on and no single file states:

- `end` is always the last event, after an `error` or not, and tokens already produced are written first.
- A failed or stopped reply is still charged to the ledger, once per `streamId`, so a rerun of the job adds nothing.
- Only a completed reply is cached; a cache that fails is a miss.
- A regenerate deletes the old reply only when the id and text match the Session's latest user Message, so a prompt that never arrived
  cannot delete an earlier reply.

## Run

The same send with `mode: "run"`. In the worker a Run is a LangGraph graph checkpointed in Postgres
([ADR-0033](./adr/0033-runs-on-langgraph-checkpointer-owns-resume.md)).

```mermaid
flowchart LR
  start((start)) --> ld[language<br/>Intake Agent]
  start --> ss[session<br/>Intake Agent]
  ld --> brief[buildBrief]
  ss --> brief
  brief --> orch[orchestrator<br/>createAgent loop]
  orch -->|turn: parallel tool calls| dg[delegate Agents<br/>analyst, critic, researcher]
  dg -->|tool results| orch
  dg <-->|researcher's own loop| web[web_search, web_fetch]
  orch -.->|askUser, once: Run waits, no job| ask[user's next Message<br/>or timeout job]
  ask -.->|resume job| orch
  orch -->|handoff: findings| out[output<br/>Output Agent]
  out --> done((end))
```

- Only the Output Agent's tokens reach the stream.
- An Agent that fails leaves a gap and the Run ends `partial`; only the Orchestrator or the Output Agent can fail it.
- A waiting Run holds no job. The User's next Message or the timeout job claims it, whichever comes first
  ([ADR-0038](./adr/0038-any-number-of-clarifying-questions-per-run.md)).
- `web_fetch` reads through Tavily, so the worker never connects to a URL a model chose.

## Release

Release Please opens one release PR per component; its tag starts that app's deploy workflow, which calls Render's deploy hook. Render's
own auto-deploy is off. Migrations run in the server's build, so the schema moves before the new server starts, and the worker deploys
on a `db` release too.

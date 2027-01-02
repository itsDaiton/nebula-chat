# Architecture

How Nebula Chat fits together today: the running pieces, the packages they are built from, the data
they keep, and the flows that cross more than one app. Each diagram draws what the code does now;
a design that is only proposed lives in its ADR. Feature-level flows sit next to their prose:
sign-in, the Claim and the Message allowance in [auth.md](./auth.md), log export and runtime log
levels in [logging.md](./logging.md). Domain terms (Session, Message, Direct reply, Run) are
defined in [GLOSSARY.md](../GLOSSARY.md).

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
  browser <-->|"/api/live WebSocket<br/>auth cookie"| server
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

- **The server** is the only thing a browser or the CLI talks to: auth, reads, persisting user
  input, relaying replies over SSE, and telling open tabs what changed over the [Live channel](#live-channel). It holds no LLM keys.
- **The worker** owns every model call ([ADR-0013](./adr/0013-worker-app-owns-all-llm-execution.md)).
  It takes jobs off Redis, not HTTP. Its `/health` route exists because Render's free plan runs
  it as a web service that sleeps. The browser's ping on page load and before a send wakes it; the
  server's ping on every enqueue is a backup, since Render's edge can answer it with a bot challenge.
- **Redis** carries auth state, the job queue, per-reply streams, Live channel events and worker presence; see
  [Redis keyspace](#redis-keyspace).
- **Telemetry** goes straight from each process to Grafana Cloud over OTLP, with no collector
  ([logging.md](./logging.md#exporting-logs)).

## Workspace packages

Arrows point from a package to the workspace packages it depends on.

```mermaid
flowchart TD
  subgraph apps
    client[client]
    server[server]
    worker[worker]
    cli[cli]
  end

  subgraph libs
    auth[auth]
    contracts[contracts]
    db[db]
    errors[errors]
    otel[otel]
    redislib[redis]
  end

  client --> contracts & errors
  cli --> contracts
  server --> auth & contracts & db & errors & otel & redislib
  worker --> contracts & db & errors & otel & redislib
  auth --> contracts & db & otel & redislib
  contracts --> errors
  db --> contracts & otel
  redislib --> otel
  otel --> contracts
```

- `server` and `worker` never import each other. What they share is a lib: `contracts` for the
  job payload and reply stream events, `otel` for logging and process wiring, `db` and `redis` for
  the clients.
- `cli` is a client of the public HTTP API ([ADR-0029](./adr/0029-operator-cli-as-an-api-client.md)), and so is
  `client`. Both import only vocabulary from a lib (limits, provider lists, auth codes from `contracts`; error codes
  from `errors`), never server code.

## API contract

The server's Zod route schemas are the single source of the HTTP contract
([ADR-0018](./adr/0018-fastify-zod-openapi-named-schemas-env-free-spec.md)).

```mermaid
flowchart LR
  routes["Server route schemas<br/>*.validation.ts"] -->|pnpm generate:openapi| spec["openapi/openapi.yaml"]
  spec -->|"pnpm generate:api<br/>Orval, no Operator tag"| clientgen["Client hooks + MSW mocks<br/>apps/client/src/libs/api/generated"]
  spec -->|"pnpm generate:api<br/>Orval, Operator and Admin tags"| cligen["CLI fetch client<br/>apps/cli/src/api/generated"]
```

better-auth's `/api/auth/*` routes are not in this spec; they have their own reference at
`/api/auth/reference` ([auth.md](./auth.md#interactive-reference)).

## A request through the server

Every route is registered in `apps/server/src/app.ts`. There is no global auth hook: each route
declares an Access level and the `authGate` plugin attaches its gate, so a route without one fails boot.

```mermaid
flowchart TD
  req([HTTP request]) --> log1["requestLogging onRequest<br/>http.request.received · debug"]
  log1 --> which{path}
  which -->|"/api/auth/admin/*"| nf["authGate → 404 NotFound<br/>never reaches better-auth"]
  which -->|"/api/auth/*"| ba["authGate → better-auth handler<br/>reply hijacked"]
  which -->|"/, /health, /docs"| public[Public handler]
  which -->|"/api/..."| gates["Route gates<br/>Access level gate (onRequest):<br/>user / registered / admin / operator ·<br/>rate limit (internal, admin, Session create, send, Live channel)"]
  gates --> pre["Route preHandlers<br/>e.g. messageAllowanceHook,<br/>spendAllowanceHook"]
  pre --> handler["route handler → service → repository"]
  handler --> pg[(Postgres)]
  gates -->|"401 / 403 / 404 / 429"| err
  handler -->|throws| err["errorHandler<br/>shared error envelope"]
  handler --> res([Response])
  err --> res
  ba --> res
  public --> res
  res --> log2["requestLogging onResponse<br/>http.request.completed · info"]
```

- **Gates** read the auth session from the cookie cache, else Redis, and bind `user.id` to
  `req.log`. The Live channel's handshake skips the cache, so a revoked auth session cannot open a socket. `requireRegistered` turns a Guest away with `403`. `requireAdmin` answers a non-Admin `404` and skips the cookie
  cache and wants an Admin whose auth session passed two-factor ([auth.md](./auth.md#route-protection)).
- **Errors** are thrown as `AppError`s and shaped once by the error handler
  ([ADR-0011](./adr/0011-shared-errors-lib-and-typed-envelope.md)); only `5xx` is logged there.
- **Rate limits**: per client IP on `CF-Connecting-IP`, in memory for the Fastify routes and in Redis for
  better-auth; Profile image uploads are capped per User. Every number is in [rate-limits.md](./rate-limits.md).

## Data model

Postgres, through Drizzle (`libs/db/src/schema.ts`). `users`, `session`, `account` and
`verification` are better-auth's tables; `sessions`, `messages`, `runs` and `steps` are the chat
domain. Two
similar names on purpose: `session` is a sign-in (an _auth session_), `sessions` is a chat
Session.

```mermaid
erDiagram
  users ||--o{ session : "signs in with"
  users ||--o{ account : "authenticates through"
  users ||--o{ sessions : owns
  sessions ||--o{ messages : holds
  sessions ||--o{ runs : "starts"
  messages ||--o| runs : "triggers"
  runs |o--o{ messages : "produces"
  runs ||--o{ steps : "takes"
  users ||--o{ own_keys : "stores"
  users |o--o{ model_calls : "is billed for"
  sessions |o--o{ model_calls : "is billed for"
  runs |o--o{ model_calls : "is billed for"

  users {
    uuid id PK
    text email UK
    boolean email_verified
    text image
    text profile_image_key
    boolean is_anonymous
    timestamp pending_deletion_at
  }
  session {
    uuid id PK
    text token UK
    uuid user_id FK
    timestamp expires_at
  }
  account {
    uuid id PK
    uuid user_id FK
    text provider_id
    text account_id
    text password
  }
  verification {
    uuid id PK
    text identifier
    text value
    timestamp expires_at
  }
  sessions {
    uuid id PK
    uuid user_id FK
    text title
    text model
    jsonb parameters "as set, sent with each Direct reply"
  }
  messages {
    uuid id PK
    uuid session_id FK
    text role "user or assistant"
    text content
    integer token_count
    uuid run_id FK "nullable: the Run that produced it"
    integer regenerations "times a user Message was answered again"
  }
  runs {
    uuid id PK
    uuid user_id FK
    uuid session_id FK
    uuid message_id FK "the triggering user Message"
    text status "queued, running, completed, partial, failed or cancelled"
    jsonb brief
    integer tokens_used
  }
  steps {
    uuid id PK "derived from Run, phase and Agent"
    uuid run_id FK
    text phase "intake, orchestrator, delegate, tool or output"
    text name "Agent or tool"
    integer attempt
    jsonb input
    jsonb output
    text status "running, completed or failed"
  }
  model_calls {
    uuid id PK
    text idempotency_key UK
    uuid user_id FK "nullable"
    uuid session_id FK "nullable"
    text model
    integer input_tokens
    integer cached_input_tokens
    integer output_tokens
    integer reasoning_tokens "part of output_tokens"
    jsonb parameters "effort, temperature, maxOutput as sent"
    numeric cost_usd
    text outcome "completed, failed or cancelled"
    boolean cached
    boolean own_key "ran on an Own key"
  }
  own_keys {
    uuid id PK
    uuid user_id FK
    text provider "openai or anthropic, one per User"
    text ciphertext "RSA-OAEP, only the worker can read it"
    integer key_version
    text last_four
    text status "pending, valid or invalid"
  }
```

- Every foreign key cascades on delete, so deleting a User removes their Sessions and Messages. The
  exception is `model_calls`, an append-only ledger the worker writes for every model call and cache
  replay (ADR-0030): its references are set null instead, so usage totals survive a Purge.
- `own_keys` holds a User's Own key as ciphertext only the worker's private key opens (ADR-0037); the server
  writes it, the worker reads it by id at every Model call and never keeps the plaintext.
- better-auth keeps live sign-ins and verification tokens in Redis (`secondaryStorage`), so the
  `session` and `verification` tables stay empty in practice.
- An assistant Message's `id` is its reply stream's `streamId`, so one id names both.
- A Run's LangGraph checkpoints live outside this model, in the `langgraph` schema the worker's
  checkpointer creates at boot (ADR-0033). Drizzle never sees them, and they are deleted when the Run ends.

## Redis keyspace

| Key or channel                             | Written by     | Read by      | Lifetime                    | Purpose                                                                           |
| ------------------------------------------ | -------------- | ------------ | --------------------------- | --------------------------------------------------------------------------------- |
| `auth:*`                                   | better-auth    | better-auth  | set by better-auth          | Sign-in sessions, verification tokens, auth rate-limit counters                   |
| `auth:profile-image-uploads:<userId>`      | server         | server       | 1 hour window               | Profile image upload limit                                                        |
| BullMQ queue `direct-replies`              | server         | worker       | last 1000 kept              | Direct reply jobs, IDs and resolved Parameters (`@nebula-chat/contracts`)         |
| BullMQ queue `clarifying-question-timeout` | worker         | worker       | removed when it completes   | One delayed job per Clarifying question (Run, question IDs); fires on no answer   |
| BullMQ queue `runs`                        | server         | worker       | last 1000 kept              | Run jobs, IDs only (`@nebula-chat/contracts`)                                     |
| `stream:<streamId>` (Redis Stream)         | worker         | server       | 1 hour after the reply ends | One reply's events: tokens, usage, a Run's Step events and status, `error`, `end` |
| `stream-owner:<streamId>`                  | server         | server       | 24 hours                    | Who may read a reply stream; the assistant Message does not exist yet             |
| `session-stream:<sessionId>`               | server         | server       | 24 hours                    | The Session's latest reply stream, for a reloaded page to re-attach to            |
| `stream-ended:<streamId>`                  | worker         | server       | 24 hours                    | The stream has its terminal event: tells an expired stream from a queued one      |
| `stream-cancel:<streamId>`                 | server         | worker       | `STREAM_CANCEL_TTL_SECONDS` | The User asked to stop the reply                                                  |
| `live:<userId>` (pub/sub)                  | server, worker | every server | message                     | What changed for a User; an instance listens while it holds one of their sockets  |
| `worker-presence` (pub/sub)                | server         | every worker | message                     | Its subscriber count is how many workers are awake, for the Operations page       |

Production Redis bills per command, and an idle BullMQ worker keeps polling. Every worker therefore
waits 5 minutes per idle fetch and checks for stalled jobs every 5 minutes ([ADR-0009](./adr/0009-nebula-chat-redis-lib.md)).
A new job still wakes the fetch at once. While a queue holds a delayed job, its worker wakes every 10 s instead, so the daily Purge is not one
([ADR-0031](./adr/0031-worker-runs-all-background-jobs.md)).

## Live channel

One WebSocket per open tab tells it which of its User's things changed elsewhere
([ADR-0040](./adr/0040-live-channel-over-websocket-beside-sse.md)). An event names the entity and carries no state: the tab
refetches it over HTTP. Replies never travel here; they stay on SSE.

```mermaid
sequenceDiagram
  autonumber
  participant A as Tab A
  participant S1 as Server 1
  participant PG as Postgres
  participant R as Redis
  participant S2 as Server 2
  participant B as Tab B<br/>useLiveChannel

  B->>S2: GET /api/live (upgrade, auth cookie)
  Note over S2: Access level gate · liveOriginHook · rate limit
  S2-->>B: 101
  S2->>R: SUBSCRIBE live:{userId} (the User's first socket here)
  A->>S1: PATCH /api/sessions/:sessionId
  S1->>PG: rename
  S1->>R: PUBLISH live:{userId}
  S1-->>A: 200
  R->>S2: message
  S2-->>B: session.changed {sessionId}
  B->>S2: GET /api/sessions, GET /api/sessions/:sessionId
```

- **Events.** Creating, renaming, archiving and restoring a Session send `session.changed`. The tab that made the change gets it too.
  `reply.changed` goes out when a reply is enqueued and when it ends for any reason, a Run that starts waiting on its question included. A tab
  showing that Session refetches it with its Messages, and joins the stream it names over SSE, from the start
  (`useReplyResume`); the tab that sent it is already following. Once the reply ended, the refetch shows what was saved.
  When the worker has checked an Own key it sends `ownKey.changed`, and the tab refetches the User's Own keys.
- **Lost events.** Pub/sub reaches only whoever listens at that moment, so every open after the first is a resync: the tab
  invalidates every query the channel keeps fresh (`modules/live/utils/invalidations.ts`). A publish that fails is logged and never fails the write.
- **Staying alive.** The server pings every 30 s, under Cloudflare's 100 s idle limit, and terminates a socket that left the last ping unanswered.
- **Closing.** After an hour the server closes with 4000 and the tab reconnects at once, which checks its auth session again. A
  shutdown closes with 1001. Ban, the start of an Account deletion and Sign out everywhere publish a revoke on the User's channel, which every instance
  keeps to itself: it closes that User's sockets with 4401, and the tab never reconnects. A User's 11th socket on an instance closes their oldest with 4008;
  that tab waits until it is next visible. On any other drop the tab waits a random time up to 0.5 s, doubling to 30 s, or until it is online or visible again.

## Direct reply

One Direct reply, from send to the last token. Sending and reading are separate requests
([ADR-0014](./adr/0014-redis-streams-delivery-and-split-send-stream-api.md)): the send returns
before any model work, and the reply is read from a Redis Stream the worker writes.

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
    loop while tokens arrive, at most every 200 ms
      W->>R: XADD stream:{streamId} token (the text since the last one)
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

- **Order.** The worker appends events one after another, so tokens arrive in the order the
  model produced them, and `end` is always last. The first token goes out at once; those that arrive while
  an append is in flight, or within 200 ms of the last `token` event, share the next one. Any other event sends them on at once.
- **Failure.** Any failure in the worker becomes an `error` event carrying the shared error
  envelope, then `end`. Tokens already produced are written first.
- **A sleeping worker** only delays the reply: the job waits in the queue, and the relay keeps
  the SSE response open with keep-alive comments.
- **Resume.** A dropped connection, or one silent for longer than the keep-alives allow, reconnects with backoff, sending the last event id it saw
  (`lastEventId`, or `Last-Event-ID` from an `EventSource`); the relay reads on from exactly that
  entry, and the client skips any entry at or before it, so no token is lost or doubled. Once the
  stream has expired the relay answers 404 and the client shows the persisted Message instead.
- **Re-attach.** `GET /api/sessions/:sessionId` names the Session's reply still in flight as
  `activeStreamId`, and the Run producing it as `activeRunId`; a page reloaded mid-reply, or a Session opened again after leaving it mid-reply, or open in another tab,
  follows it from its start.
- **Cancel.** `POST /api/streams/:streamId/cancel` (owner-checked; a no-op once the reply has
  ended) raises `stream-cancel:{streamId}`. The worker polls it while streaming, aborts the
  model call through an `AbortSignal`, persists what it had produced, and ends the stream with
  `end` `{ reason: 'cancelled' }`. A reply cancelled while its job is queued never reaches the
  model.
- **Response cache.** Before the model call the worker looks up a Cache entry (Session + Model + Parameters +
  hash of the user Message, ADR-0009). A hit replays the stored Streaming tokens and usage into the
  stream, persists the Message as `cached` and never calls the model; a completed reply is captured
  after it ends. Cancelled and failed replies are never captured, `regenerate` in the job payload
  skips the lookup and overwrites the entry, and a failing Redis is a miss.
- **Regenerate.** The same send with `regenerateMessageId` answers the Session's latest user Message again: in the send's
  transaction the server deletes that Message's old reply, stores no new Message and adds one to its `regenerations`,
  which the Message allowance counts. A Direct reply's job carries `regenerate`. An id or text other than that Message's
  is stored as a new Message, so a prompt that never arrived cannot delete an earlier reply.
- **Model call ledger.** Every model call the worker makes is recorded once in `model_calls`
  (ADR-0030), keyed by the reply's `streamId` so a rerun of the same job adds nothing: the
  provider-reported input, cached-input and output tokens (our own count, flagged, when it reports
  none), the reasoning tokens within the output, the Parameters it was sent with, the cost at the
  catalog price, the duration and the outcome. A failed or stopped reply is
  recorded with the tokens used so far, and a Cache entry replay as a zero-cost `cached` call.

## Run

A Registered user can send one Message with `mode: "run"`. The send path is the Direct reply's,
except that a Guest gets `403 Forbidden`, the server also creates a `queued` Run in the same
transaction, enqueues a Run job on `runs` and answers `{ messageId, streamId, runId }`. The reply
is read from the same stream.

In the worker the Run is a LangGraph graph ([ADR-0033](./adr/0033-runs-on-langgraph-checkpointer-owns-resume.md)),
checkpointed in Postgres under the Run's id:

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

- **Steps.** Each Agent call is a Step, upserted under an id derived from the Run, phase and Agent
  (an Orchestrator turn's from its turn number, a delegate's from the Orchestrator's tool-call id),
  with its turn, parent, full input and output, tokens and status. It is announced on the stream as
  `step-started` (with its `attempt`, `turn` and `parentStepId`) and `step-finished`, and its Model
  call is recorded under the Step's id. The tokens its Steps reported, failed ones included, are the Run's total.
- **Intake.** The two Intake Agents, `language` and `session`, run in parallel on cheap Models and
  return structured output. One that fails leaves its part of the Brief missing, and the Run ends
  `partial`. On a Session's first message `session` has no history to summarise: it is skipped, with no
  model call or Step, and the Brief names it in `skipped`, which never makes a Run `partial`.
- **Brief.** `buildBrief` merges their outputs into one JSON object keyed by Agent
  (`{ language, session, missing, skipped }`), stores it on the Run and passes that JSON down.
- **Orchestrator.** A LangChain `createAgent` tool-calling loop on a strong Model, run nested in its
  node. It opens with the Brief and the user's message; its only tools are the delegate Agents
  (`analyst`, `critic`, `researcher`), each taking `{ task }`, so a delegate never delegates. A
  delegate with no tools answers with one plain model call. Several calls in one turn run in parallel, up to
  `RUN_PARALLEL_DELEGATES` per Run, and their results feed the next turn. It hands off by replying
  without a tool call: that reply is its findings. Its middleware records each turn and delegate
  as a Step, turns a delegate's error or timeout into an error tool result, and ends the loop at
  `RUN_TURN_CAP` turns or once the Run's tokens pass `RUN_HANDOFF_THRESHOLD` of `RUN_TOKEN_BUDGET`.
  A forced handoff passes the delegates' results so far as partial findings, and the Run ends
  `partial`, as it does when any delegate Step failed.
- **Clarifying question.** The Orchestrator may call `askUser` once per turn, again after each answer, and never
  after an unanswered question (ADR-0038). Each question is saved as an assistant
  Message, the Run becomes `waiting`, `run-waiting` ends the stream and the job completes, so the Run holds no
  job. The user's next Message in the Session is the answer: the server claims the `waiting` Run (to `queued`) in the
  transaction that saves it, removes the delayed `clarifying-question-timeout` job and enqueues a resume job.
  If `CLARIFYING_QUESTION_TIMEOUT_MS` passes first, that job claims the Run and enqueues a resume without an answer
  (the Run ends `partial`). Stop, Archive and Ban raise the Run's cancel flag and promote the job, which ends the Run `cancelled`.
- **Tools.** Tools are granted per Agent in code, and only to delegates: the `researcher` has
  `web_search` (Tavily) and `web_fetch`. A delegate with tools runs its own `createAgent` loop,
  without a checkpointer (its tools only read, so a crash re-runs it whole). Each tool call is a
  `tool` Step under the delegate's Step; a tool's failure goes back to the delegate as a typed error
  result. After `RUN_DELEGATE_TOOL_CALL_CAP` calls the delegate is offered no tools, so it answers
  with what it has. `web_fetch` reads a page through Tavily Extract: the worker never connects to the URL,
  and refuses any URL that is not HTTP(S) before a request is sent.
- **Output.** The Output Agent is always the last node. It reads the Brief as JSON and the
  findings, and streams the answer in the Brief's language. Only its tokens reach the stream. The
  answer is persisted as an assistant Message linked to the Run.
- **Cancel.** The worker polls the stream's cancel flag for the whole Run, and checks it again at
  the start of each Orchestrator turn, aborting the graph through an `AbortSignal` that reaches the
  model call in flight. The finished Steps and the answer streamed so far are kept, the in-flight
  Model calls are recorded `cancelled`, and the stream ends with `end` `{ reason: 'cancelled' }`. A
  Run past `RUN_TIMEOUT_MS` is aborted the same way and fails.
- **End.** The Run ends `completed`, `partial`, `failed` or `cancelled`, its checkpoints are
  deleted, and the stream ends with `run-finished` and then `end`.

## The client

```mermaid
flowchart TD
  root["RootLayout"] --> router["TanStack Router<br/>file-based routes"]
  router --> guard["_app beforeLoad guard<br/>ensureSession: get-session,<br/>else sign-in/anonymous"]
  guard --> pages[Pages and modules]
  pages --> query["TanStack Query<br/>Orval hooks"]
  pages --> stores["Zustand stores<br/>UI state only"]
  pages --> authc["better-auth client<br/>/api/auth/*"]
  pages --> chat["useChatStream"]
  root --> live["useLiveChannel<br/>openLiveChannel"]
  live -->|invalidates| query
  query --> axios["axios mutator<br/>withCredentials"]
  chat --> axios
  chat --> streaming["chat/streaming<br/>sendReply, followReply,<br/>followStream, applyStreamEvent"]
  streaming --> fetch["fetch stream mutator<br/>parseSseStream"]
  axios --> api([Server API])
  fetch --> api
  live <-->|WebSocket| api
  authc --> api
```

- **Server state** is TanStack Query only, through hooks Orval generates
  ([ADR-0012](./adr/0012-adopt-tanstack-query-for-server-state.md)); Zustand holds UI state.
- **The reply stream** is the one request that bypasses axios: it needs the raw `Response` body.
- **Routing** is file-based TanStack Router
  ([ADR-0025](./adr/0025-tanstack-router-replaces-react-router.md)); a `beforeLoad` guard on the
  pathless `_app` route resolves the session before any page but the chat renders. The chat shell shows at once, and
  its requests wait for the session.

## Build, release and deploy

```mermaid
flowchart LR
  pr[Pull request] --> build["build.yml<br/>changed packages: format, typecheck, build, lint<br/>beside one test + coverage leg each"]
  pr --> mega[mega-linter.yml]
  build --> result{build-result}
  build -->|"after the tests, not gating"| sonar[SonarCloud quality gate]
  result -->|green| main[Merge to main]
  main --> rp["release-please.yml<br/>one release PR per component,<br/>auto-merged"]
  rp --> tags["Tags such as<br/>nebula-chat-server-v*"]
  tags --> ds[deploy-server.yml] --> rs["Render: server<br/>build bundles, runs db:migrate"]
  tags --> dw[deploy-worker.yml] --> rw["Render: worker<br/>build bundles"]
  tags --> dc[deploy-client.yml] --> rc[Render: client]
  main -->|"grafana/dashboards/** changed"| dg[deploy-grafana-dashboards.yml] --> gc[Grafana Cloud]
```

- Render's own auto-deploy is off; a deploy workflow POSTs the service's deploy hook when a
  release tag for the app, or for a lib it is built from, is pushed.
  `validate-deploy-triggers.yml` fails CI when a deploy workflow misses one.
- Migrations run in the server's build, so the schema moves before the new server starts. The
  worker reads the same schema and deploys on a `db` release too.

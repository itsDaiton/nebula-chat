# ADR-0046: Mock Sessions answer from scripts, and end-to-end tests run the whole app in containers on them

- **Status:** Proposed
- **Date:** 2027-01-02
- **Deciders:** @itsDaiton
- **Related:** amends [ADR-0008](./0008-vitest-unit-testing-with-an-enforced-coverage-gate.md) (unit tests only, no testcontainers);
  builds on [ADR-0013](./0013-worker-app-owns-all-llm-execution.md) (the worker makes every Model call) and
  [ADR-0027](./0027-admin-role-two-factor-full-read-and-audit-log.md) (who may act as an Admin)

## Context

Trying a Direct reply or a Run costs tokens, and a Run makes many Model calls. So Runs are rarely tried by hand, an agent without a key
cannot try a reply at all, and nothing checks the client, server, worker, Postgres and Redis together. The unit tests replace our
provider clients with scripted ones, so they never cover those clients or their stream parsing.

## Decision

1. **The providers are faked over HTTP, not in our code.** A mock reply goes through the same clients, stream parsing, Run graph, Steps,
   Model call records and reply streams as a real one. Only the address the clients call differs.
2. **The fake is [aimock](https://github.com/CopilotKit/aimock), at a pinned version, inside the worker.** It listens on loopback only, and
   starts with the first mock reply, so it costs nothing while unused. Tavily's search and page reading are faked there too.
3. **Mock is a property of the Session**, chosen when it starts and fixed for its life, like its Reply mode. The worker reads it from the
   Session, never from the job, so a retry or a resumed Run cannot lose it. A mock reply never falls back to a real provider and never
   uses an Operator or Own key.
4. **`MOCK_MODE` decides who may start one:** `off` (the default), `admin` (an Admin signed in with two factors, as for the admin dashboard)
   or `only` (every Session is a Mock Session, and no provider key is needed). Production refuses to boot with `only`.
5. **Mock Model calls are recorded, marked and free.** The Inspector shows them like any other; admin usage figures leave them out.
6. **Replies come from hand-written scenarios**, each picked by its prompt. Any other text gets the normal one.
7. **`pnpm dev:mock` runs the app with hot reload in `only`**, with its own Postgres and Redis containers. It also fakes Resend and the
   breached-password check, which `admin` never does.
8. **End-to-end tests live in `apps/tests`, always mocked.** Testcontainers starts the client, server, worker, Postgres and Redis from
   `docker-compose.yml`. Playwright drives the main flows in a browser; failures such as a Redis outage are tested through the API.
9. **They never run on a pull request.** `pnpm test:e2e` runs them on a laptop or in an agent's VM, and a workflow runs them by hand on any branch and
   once a week on `main`. The app images exist for these tests: they are neither published nor deployed.

## Considered options

- **Fake model classes inside the worker.** Kept for unit tests. Rejected here: they skip the code most likely to break, our provider
  clients and their stream parsing.
- **MockServer.** Older and more widely used, and it passed the same trial. Rejected: it is a Java service of its own, about 250 MB of
  memory, so the production switch would need another deployed service. aimock added about 48 MB to a Node process.
- **Recorded real replies.** Rejected as the source of scenarios: recordings go stale with every prompt change and cannot be made to fail on demand.
- **A mock switch per Message.** Rejected: mock and real Messages would share one history, and a real Model would read scripted replies.
- **A switch that turns Redis off.** Rejected: replies are delivered through Redis, so the app without it is not the app. One test stops it instead.
- **Containers for Postgres and Redis only.** Rejected: the built images and the addresses between the apps would stay untested.
- **End-to-end tests on every pull request.** Rejected: building every image takes minutes, and unit tests already gate the merge.

## Consequences

- Scripts can drift from what the providers really send. A small check against real OpenAI and Anthropic, run only by hand, is what
  notices; it costs a few tokens.
- A scenario has to state its token usage, or OpenAI calls are recorded with none.
- A change to an Agent's prompt or tools can break the Run scenarios, which match on them.
- A breakage between the apps can reach `main` and stay until the weekly run, unless someone runs the tests first.
- Mock Runs in production still use the production Redis, so they count towards its command budget.

---
paths:
  - 'apps/worker/src/**/tests/**'
  - 'apps/worker/vitest.config.mts'
---

# Testing

The monorepo-wide rules live in the root [`AGENTS.md`](../../AGENTS.md#testing) and
[ADR-0008](../../docs/adr/0008-vitest-unit-testing-with-an-enforced-coverage-gate.md); the worker's seams are in
[apps/worker/AGENTS.md → Testing](../../apps/worker/AGENTS.md#testing). A test goes through a job processor with
in-memory ports and asserts what the world sees: events, persisted rows, ledger entries, log lines.

- **Never recompute what the code derives.** An id, key or hash an assertion needs is read back from the result
  (`stepNamed('researcher').id`), never rebuilt with the implementation's own helper; the helper has its own test
  (`stepId.test.ts`). A test that calls the code it checks passes whatever the code does.
- **Never assert a mocked factory's arguments.** Mocking `createLLM` to check it got `{ streaming: true }` tests the
  mock. Script the model's behaviour through the port and assert the reply.
- **No tests of a library.** A one-line wrapper (`pLimit(10)`) has no behaviour of its own; its caller's test covers it.
- **No impossible inputs.** An `as unknown as` or `as never` cast that forces a value the types forbid tests
  a branch nothing can reach; delete the branch, not add the cast.
- **Fakes with a port live beside it** (`ownKeys/tests/ownKeyFakes.ts`, `jobs/tests/runFakes.ts`), not copied per test file.

---
paths:
  - 'apps/worker/src/runs/**'
---

# Runs

- One file per job: a graph node (`runs/nodes/`), the Orchestrator's turns and delegate calls (`runs/orchestrator/`), a delegate and its tool loop (`runs/delegates/`), settling a Run (`settleRun.ts`), its end status (`runStatus.ts`). A runner or node that grows a second job gets a new file, not another section.
- A Run is settled through `settleRun` (Message, `finishRun`, checkpoints, `run-finished`), never by a copy of that sequence. A stopped Run's partial Message takes the Run total as its `tokenCount`, as before.
- Every id derived from a Run (Step, turn, delegate, tool, question Message, timeout stream) comes from `steps/stepId.ts`. Two places that must agree call the same function; what it hashes never changes, or a Run in flight loses its rows.
- Limits are `RunLimits` in `runLimits.ts`; `RunModels` is `runModels.ts`. Neither lives in the file that happens to use it.
- Whether an error ends the Run is decided by `isRunFatal` (`runErrors.ts`), the same call for an Intake Agent and a delegate. A tool's own failure is a result the delegate handles, never fatal.
- An error result handed back to a model is built by `errorToolMessage` (`toolResults.ts`). Telling an Agent's own failure from plumbing around it is `trackOwnFailure` (`ownFailure.ts`).
- A Run's token use is a `TokenTally` (`tokenTally.ts`), never a bare counter: Steps `add`, a resumed Run `seed`s, the budget reads `used`. A node that may be skipped takes `skipWhen`, not its own wrapper.
- Importing from `graph/graph.ts` for a constant or type pulls in every node: share it from `graph/state.ts` or the file that owns it.

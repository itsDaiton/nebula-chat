---
paths:
  - 'apps/worker/src/llm/**'
---

# Model calls

- Every model call goes through `callModel` (`llm/callModel.ts`): it takes the process-wide concurrency slot, then opens the `chat <model>` span inside it. No other file imports `llmConcurrencyLimiter` or opens a model span.
- Wrap the one call, not the Step around it: a delegate's tool loop wraps each model call, never the tools between them.
- A call's usage comes from `estimateUsage` (the provider's figures, else our count of what was sent and produced) or `reportedUsage` (provider figures only, for a call that streams nothing). Never hand-build a `CallUsage`.
- `CallUsage`, `sumUsage` and `billedTokens` live in `llm/callUsage.ts`; the ledger writer imports them, never the reverse.
- A streamed call goes through `streamModel`, which merges usage across chunks and reports what streamed even when the call is stopped or fails.
- `HistoryMessage` and its conversion to LangChain messages live in `llm/history.ts`.
- Everything the worker knows about one provider (its Operator key variable, its client, its key-check request) is one entry of `PROVIDERS` in `llm/providers.ts`, typed over every `ModelProvider`. Never branch on a provider name elsewhere; add the entry.
- Whether a Model takes a temperature is `acceptsTemperature` (`llm/createLLM.ts`), used by the client and by an Agent's recorded parameters alike.

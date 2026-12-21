---
paths:
  - 'apps/worker/src/llm/**'
---

# Model calls

- Every model call goes through `callModel` (`llm/callModel.ts`): it takes the process-wide concurrency slot, then opens the `chat <model>` span inside it. No other file imports `llmConcurrencyLimiter` or opens a model span.
- Wrap the one call, not the Step around it: a delegate's tool loop wraps each model call, never the tools between them.
- A call's usage comes from `estimateUsage` (the provider's figures, else our count of what was sent and produced) or `reportedUsage` (provider figures only, for a call that streams nothing). Never hand-build a `CallUsage`.
- `CallUsage`, `sumUsage` and `billedTokens` live in `llm/callUsage.ts`; the ledger writer imports them, never the reverse.
- A streamed call goes through `streamModel`, which merges usage across chunks and reports what streamed even when the call is stopped or fails. It also reads why the reply ended: a declined one throws a `BadRequestError` for the User, and one that hit a token limit comes back with `end: 'cutOff'`, which a Direct reply saves but never caches.
- `HistoryMessage` and its conversion to LangChain messages live in `llm/history.ts`.
- Everything the worker knows about one provider (its Operator key variable, its client, its key-check request) is one entry of `PROVIDERS` in `llm/providers.ts`, typed over every `ModelProvider`. Never branch on a provider name elsewhere; add the entry.
- Whether a call sends a temperature is `acceptsTemperature` (`llm/createLLM.ts`), read from the Model's declared Parameters at its default effort. An Agent's Parameters are checked at catalog load (`resolveParameters`) and sent and recorded as written, never dropped.
- A reply's token figure is one number: what the provider reported for the call, else our own count (`estimateUsage`). The stream `usage` event, the Direct reply's `Message.tokenCount` and its ledger row carry that figure; a Run's `tokenCount` is the same figure summed over its Steps (`TokenTally`). `streamChat` never counts a second time for the event.

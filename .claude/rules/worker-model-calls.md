---
paths:
  - 'apps/worker/src/llm/**'
---

# Model calls

- Every model call goes through `callModel` (`llm/callModel.ts`): it takes the process-wide concurrency slot, then opens the `chat <model>` span inside it. No other file imports `llmConcurrencyLimiter` or opens a model span.
- Wrap the one call, not the Step around it: a delegate's tool loop wraps each model call, never the tools between them.
- Read a message's usage with `usageOf`, never `usage_metadata`: LangChain leaves Anthropic's thinking tokens out of it. `reasoningTokens` is part of `outputTokens`, never added to a total or a cost.
- A call's usage comes from `estimateUsage` (the provider's figures, else our count of what was sent and produced) or `reportedUsage` (provider figures only, for a call that streams nothing). Never hand-build a `CallUsage`.
- `CallUsage`, `sumUsage` and `billedTokens` live in `llm/callUsage.ts`; the ledger writer imports them, never the reverse.
- A streamed call goes through `streamModel`, which merges usage across chunks and reports what streamed even when the call is stopped or fails. It also reads why the reply ended: a declined one throws a `BadRequestError` for the User, and one that hit a token limit comes back with `end: 'cutOff'`, which a Direct reply saves but never caches.
- A provider stream that stops with no finish reason throws, since LangChain drops OpenAI's `response.failed`.
- `HistoryMessage` and its conversion to LangChain messages live in `llm/history.ts`.
- Everything the worker knows about one provider (its Operator key variable, its client, its key-check request) is one entry of `PROVIDERS` in `llm/providers.ts`, typed over every `ModelProvider`. Never branch on a provider name elsewhere; add the entry.
- A call takes resolved Parameters (`resolveParameters`) and sends them all: a Direct reply's come on its job, resolved by the server and checked again against the Session's Model, an Agent's are resolved once at catalog load. The same value goes to `createLLM`, the Step input and the ledger's `parameters`; nothing downstream drops or defaults one.
- A client calls its provider's own address unless given a `baseUrl`, which only a mock reply passes (`mock/`, ADR-0046). Never set `OPENAI_BASE_URL` or `ANTHROPIC_BASE_URL`: they apply to the whole process, where real and mock replies run side by side.
- Translating Parameters into a provider's own fields happens only in its `PROVIDERS` entry.
- Every OpenAI Model runs on the Responses API with `store: false` (`zdrEnabled`), so OpenAI keeps no reply; a Model with effort also asks for its reasoning encrypted, which a tool loop sends back.
- Every Anthropic call streams, as its SDK refuses an unstreamed one at a large max output. An Anthropic Model that fixes its temperature is sent adaptive thinking with its effort: LangChain otherwise assumes thinking is off and refuses Opus's top levels.
- A reply's token figure is one number: what the provider reported for the call, else our own count (`estimateUsage`). The stream `usage` event, the Direct reply's `Message.tokenCount` and its ledger row carry that figure; a Run's `tokenCount` is the same figure summed over its Steps (`TokenTally`). `streamChat` never counts a second time for the event.

---
paths:
  - 'apps/client/src/**/hooks/**'
---

# Hooks

Hooks in `/hooks/` are thin wrappers that read from stores or query hooks and compose logic. They must not duplicate state that already lives in a store or the query cache.

A hook that composes store state with a query or derives from it is correct; one that keeps its own `useState` for it, or only re-exposes two unrelated stores, is not.

Utility hooks that are inherently parameterised per call-site (`useDebounce`, `useEventListener`) may use `useRef` — they cannot be singleton stores.

## Orchestrate; classify elsewhere

A hook sequences calls and writes results to stores. The step that classifies a result (an error code to an outcome, a lookup table, a copy string) lives in a React-free helper beside it (`streaming/`, `utils/`) with its own test.

`useChatStream.ts` is the model: it asks `handleRefusal` whether the server refused the send, then settles the reply. A new refusal is a new entry in `streaming/errors/send.ts`; the hook gains no branch and no module-level constant. Sonar's cognitive-complexity limit (15) trips when this slips.

## No Zod values, no local types

A hook imports no Zod value (`import type` for an inferred type is fine) and declares no `type` alias: the schema lives in `utils/` and the type in `types/types.ts`. ESLint enforces both (see [client-components](client-components.md)).

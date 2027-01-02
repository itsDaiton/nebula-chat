---
paths:
  - 'apps/client/src/**/stores/**'
  - 'apps/client/src/**/hooks/**'
  - 'apps/client/src/modules/chat/streaming/**'
  - 'apps/client/src/modules/live/**'
  - 'apps/client/src/libs/**'
  - 'apps/client/src/App.tsx'
---

# State Management — react-query for server state, Zustand for client state

State is split by **kind** ([ADR-0012](../../docs/adr/0012-adopt-tanstack-query-for-server-state.md)):

- **Server state** is anything the API owns (sessions, messages, search results). It lives in the
  [TanStack Query](https://tanstack.com/query) cache and is read through the **Orval-generated hooks** in
  `src/libs/api/generated/**`; the cache owns loading, errors, dedup and refetching.
- **Client state** is what the browser owns (drawer open, selected model, input text). It lives in
  [Zustand](https://zustand.docs.pmnd.rs/) stores.
- **Chat streaming** is send, then subscribe (ADR-0014). `useChatStream` has two calls: `send` creates the Session for a
  new chat, sends the Message (202 `{ messageId, streamId }`) and follows its stream; `resume` re-attaches to one. It reads
  the thread from the store, so a caller passes only the text, the Model with its Parameters, and the Reply mode. The work is React-free in
  `modules/chat/streaming/`, one small helper per file, each writing the chat store itself: `postMessage.ts` creates the
  Session (after the allowance check) and posts the Message with the generated request functions, `replyControls.ts` owns
  the one abort controller (`beginReply` ends the reader before it, and `leaveReply` ends it when `syncRoutedChat` opens another Session: the store holds one thread, the worker still saves the reply, and going back resumes it) and `stopReply` (one the server never hears aborts the reader, and `useChatStream` settles it), `sendErrors.ts` holds one table from
  error code to what a refused send does (`handleRefusal`), `followReply.ts` follows a reply and runs its completion,
  `followStream.ts` opens and reads the stream
  (`parse/sse.ts`) and reconnects by recursion rather than a loop, `applyEvent.ts` folds each event
  into the history and returns the `ReplyEnd` when one ends the reply, `reply/history.ts` edits the trailing
  reply, and `reply/showSaved.ts` reads the saved Messages.
  `readReplyStream` is only called from `followStream.ts`; its generated react-query hook (`useReadReplyStream`) must never be used, because it
  would go through axios and buffer the body. A dropped stream reconnects with backoff, passing the last
  event id as `lastEventId` and skipping any entry at or before it; a 404 (expired) shows the saved
  Messages instead. A connection on which nothing arrives for two keep-alive intervals and a bit counts as dropped, and once the
  retries run out offline it waits for the network. `resume` re-attaches to a Session's `activeStreamId`, and its `activeRunId` for a Run (called render-time from
  `useReplyResume`), and `stopReply` posts `cancelReplyStream`, deferred until the send names the stream.
  The newest reply's lifecycle is the one `reply: ReplyState` union in the store (`sending` → `streaming` →
  `idle` | `stopped` | `failed`, with `navigating` holding that end while a new chat moves to its route).
  Move it through the store's named transitions (`beginSend`, `markStreaming`, `setReply`, `restReply`, `rejectSend`, …), never a
  raw `setState` from a hook; read "busy" with `isReplyInFlight`, and never add a parallel flag for it.
  `followReply` types token text out through `paceTokens`, one store write per animation frame, since each write re-renders and
  re-parses the whole reply: a reply that arrives in one burst still forms word by word, and a long backlog goes faster. Any other event waits
  until the text before it is written (`drain`), so a reply settles only once all of it shows. It is written at once (`flush`) on Stop, under reduced motion, in a hidden tab,
  before the saved Messages replace an expired stream, when the read ends and inside `abort()`, so nothing is written after an abort.
  Every frame is checked once by `streaming/parse/frame.ts` against the contract's `replyStreamEventSchema`, so
  `applyStreamEvent` switches on one typed event; an invalid Own key comes back as `invalidOwnKey`, which
  `offerSettingsForInvalidKey` turns into the toast.
- **Runs** ride the same stream. A Session's Reply mode (`replyMode`, ADR-0035) is fixed with its first Message:
  on a new chat the composer's Run toggle (`isRunMode` in `useRunModeStore`) chooses it and `send` passes
  it to `createSession`; once a Session exists `useRunMode` reads `replyMode` from it (off for a Guest whatever
  the store holds), the toggle shows it read-only and `ModelSelect` is disabled in a Run Session. The toggle
  resets when a new chat starts, not per send, and Regenerate (and Retry) passes the Session's mode and `regenerate: true` to `send`, which replaces the last reply under its prompt
  and names that prompt by its server id (`savedPromptId`), never by its text. `useRunMode` also returns the one `block` (`guest`, `answering` or `locked`) that disables the toggle. A `run` send answers with a `runId`: the hook puts it and an empty
  `run: RunProgress` on the trailing assistant Message and calls `useInspectorStore.showRun` (`modules/runs/stores`). The stream's
  `step-started`, `step-finished` and `run-finished` frames are checked by `parseFrame`, folded into that Message (`applyRunEvent`: a flat list of `RunStep`s in first-seen order, each
  keeping its `turn` and `parentStepId`; a higher `attempt` resets the Step in place and, for the Output Step,
  the answer) and a finished Step or the Run's end invalidates the Run's query, so the thread's card and the Inspector's
  Run view follow along (`step-started` only updates the card; finished Steps refetch at most once per 500 ms
  through `invalidateRunThrottled`, and `run-finished` refetches at once). The turn grouping is derived from that flat list when rendering
  (`groupSteps` in `modules/runs/utils`, the same one the Inspector uses), never stored. Stop cancels a Run like a Direct reply: `run-finished` sets
  `cancelled`, and the reply keeps its Steps even when no answer had streamed. A `403 Forbidden` to a Run send returns the text to the composer and toasts the error.
  A Run send names no `model` and no `parameters`. `useModelStore` drafts the Session's Parameters beside its Model: opening a Session loads them, a new
  chat clears them, and each Direct send carries them. `useModel` returns only those the picked Model takes (`acceptedParameters`, over the
  contracts' `resolveParameters`) and a new pick drops the rest, so no send is refused for a stale value. `useModelBlock` names why a Model takes no sends as one `ModelBlock`: `retired`, or for a Premium model
  `sign-up` (a Guest) or `verify` (an unverified user). It reads the catalog and what a 410 `ModelRetired` or 403 `ModelNotAllowed`
  taught this tab (`useLearnedBlocksStore`, since the browser may keep the catalog an hour). While the picked Model is blocked,
  `RetiredNotice` sits above a Direct composer and `ChooseModel` replaces send; its picker row is greyed out, not picked.
  `useAllowance` is the one read of either allowance (`left` or `spent`, messages for a Metered user, spend for a verified one); a send refused
  at one sets `allowanceReached`, so the wall shows on a stale read. The wall takes the composer's place (`useComposerWall`).
  `useChatSession` selects the newest Run of the Session on screen (or none) when it changes. A Run that failed, or was cancelled
  before it wrote anything, saved no Message: its prompt carries `unansweredRunId`, which `mapSessionMessages` turns into an empty reply for its card.
  A `run-waiting` frame puts the Clarifying question on the trailing assistant Message, under the saved
  question Message's id. Whether a Run is waiting is server state: `useWaitingRun` reads the Session's
  `waitingRun` and hides it while a reply is in flight; `AnswerHint` cancels it on its question stream (`cancelledRunId`
  hides it until the worker has settled the Run). An accepted send invalidates the Session, since it may have
  been the answer.

- **The Live channel** (`modules/live/`, ADR-0040) is one WebSocket per tab, opened by `useLiveChannel` in `RootLayout` while an auth
  session exists. An event only invalidates queries. What each event makes stale (`changedBy`), and what a reconnect resyncs (`KEPT_FRESH`), is listed per event in
  `modules/live/utils/invalidations.ts`; never put state in an event or read one anywhere else. `reply.changed` refetches a Session with its Messages: `syncRoutedChat` takes
  the saved Messages into the open thread when they hold a prompt or a newer reply it never got (`savedId` names the rows this tab sent
  or streamed), then `resume` joins the reply in flight after its prompt.

## Server state — the generated hooks

- Import the generated hook (`useGetSession`, `useListSessionsInfinite`, …) from its per-resource
  file, e.g. `@/libs/api/generated/sessions/sessions`. Regenerate with `pnpm frontend
generate:api` after any backend change; generated files are never hand-edited.
- Wrap it in a module hook in `/hooks/` when the view needs another shape: `useSessionList` flattens the
  pages with `select`. Type the view with the generated models (`Session`, `Message`); never re-declare
  or alias them by hand. Components that call the same hook
  share one request (react-query dedupes by query key), so no provider distributes server state.
- Use the plain, non-suspense hooks (`useSuspenseQuery: false` in `orval.config.ts`) and drive skeletons off
  `isPending` / `isFetchingNextPage`.
- **Errors are typed.** The axios interceptor in `libs/api/client.ts` rejects every failed request with an
  `AppError` from `@nebula-chat/errors`, built by `libs/api/utils/toAppError.ts`: an envelope keeps its code
  and message, anything else gets a code from its status and a generic message. `query.error` is therefore an `AppError` whose `message` is safe to
  show. The global `onError` in `libs/api/queryClient.ts` toasts every failure once; a component reads
  `query.error` only for an inline state. A query or mutation whose component shows its failure inline sets
  `meta: { inlineError: true }` and is not toasted.
- **After a write the cache cannot see, invalidate** with the generated key helpers:
  `queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() })`. `useChatStream` invalidates the
  list once it creates a Session, and the list, session detail, messages and any Run cached before it ended on `end` (a messages
  refetch mid-stream would race the reply). It also invalidates the message allowance once the send is
  accepted, the moment the server counts the message, and after a send refused at the allowance.
  Invalidate rather than hand-seed with `setQueryData`.

## Auth state — better-auth

Auth is not in `openapi.yaml`, so it goes through better-auth's own client (`libs/auth/client.ts`), never
Orval. The `_app` route guard (`routes/_app.tsx`) resolves `get-session` and, with no
session, mints a Guest via `signIn.anonymous()`; every request waits for it at the session gate
(`libs/auth/utils/sessionGate.ts`) — the server never mints one and every API route `401`s without a session. Read the session with `useAuth`, which wraps better-auth's
`useSession`; never copy it into a Zustand store or `useState`.

## Client state — Zustand

**Never use `useState`** (ESLint fails the import). Client state lives in Zustand stores. State that must not outlive its UI (a half-finished setup, a search box) resets from `useOnUnmount`'s ref callback, not an effect.

| Scenario                                                       | Use                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------- |
| Anything read from or written to the API                       | Generated react-query hook (see above)                      |
| State shared across two or more components                     | Zustand store                                               |
| Global UI state (drawer, search overlay, viewport height)      | Zustand store                                               |
| DOM measurements shared across instances (e.g. `useMultiLine`) | Zustand store keyed by content                              |
| Form field values, validation and submit state                 | react-hook-form (see [Forms](client-forms.md))              |
| Debounce timers                                                | Module-level variable alongside the store — not React state |
| Tracking a previous value across renders                       | `useRef` — not state                                        |
| Any other "local" state                                        | Zustand store in the owning module                          |

## Folder rules

- Zustand stores go in `/stores/` under the owning module or `shared/stores/` if global. The file is one short lowercase
  name without `use` or `Store` (`favorites.ts`, `runCard.ts`); the hook inside keeps its full name (`useFavoriteModelsStore`).
- Hooks (query wrappers and hooks that consume stores) go in `/hooks/`.
- One store file per concern. A store holds no API calls and does no work at module load; a query hook
  fetches on mount.

## Store conventions

Define state and named actions together in a single `create()` call. Prefer action names that express intent over generic setters:

```ts
// correct — expressive actions
export const usePanelStore = create<PanelState>((set) => ({
  leftOpen: true,
  toggleLeft: () => set((state) => ({ leftOpen: !state.leftOpen })),
  closeSheet: () => set({ sheetOpen: false }),
}));

// avoid — unclear intent at call site
export const usePanelStore = create<PanelState>((set) => ({
  leftOpen: true,
  setLeftOpen: (value: boolean) => set({ leftOpen: value }),
}));
```

A plain open/close/toggle flag is `createToggleStore()` (`shared/stores/toggle.ts`), never another hand-written copy: `useDrawerStore` and `useSearchStore` are one line each.

Inside an action, read current state with `get()` rather than a value closed over earlier.

Store types that are referenced outside the store file must live in `/types/types.ts`.

## React Context

Server state is shared through the query cache and client state through Zustand, so neither needs a
context. The providers in `routing/RootLayout.tsx` (`QueryClientProvider`, theme, tooltips) are library wiring.

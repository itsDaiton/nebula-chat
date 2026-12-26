---
paths:
  - 'apps/client/src/**/components/**'
  - 'apps/client/src/routes/**'
---

# Data states — what a surface shows while it fetches

A surface that reads a query or waits on a route never renders nothing. Async _actions_ (a button or
menu item that fires a mutation) are a separate concern.

- **First load (`isPending`): a skeleton shaped like the content.** Tiles for tiles, a chart-height block
  for a chart, rows for a list or table, built from `Skeleton` (`shared/components/ui/skeleton.tsx`). Wrap it
  in an `<output aria-label={resources…loading}>` so it is a named live region. See `AdminDataTable`,
  `OverviewPage` and `UsagePage`.
- **A changed key (filter, range, metric, sort, search, page) keeps the previous data.** Set
  `placeholderData: keepPreviousData` in the module's query options or hook (`auditQueryOptions`,
  `overviewQueryOptions`, `useUsageSeries`), never at each call site and never in Orval output. While
  `isPlaceholderData`, dim the region (`opacity-60 transition-opacity`) and set `aria-busy` on it.
- **Not for a different entity.** A key that names another User or Session drops to its skeleton: showing
  the previous one would be misleading (`UserSessionsList`, `UserDetailPanel`).
- **A failed page or table: `ErrorState`** (`shared/components/ErrorState.tsx`), with the surface's `loadFailed` title and
  a "Try again" that refetches. A refetch clears the query's error: a page holds it and passes
  `isRetrying` (`useSessionRetry`), a table drops back to its skeleton. A small region inside a panel keeps its inline `loadFailed` line.
- **Nothing to show: `StateMessage`** (`shared/components/StateMessage.tsx`), an icon, a title and a hint. `AdminTableStatus`
  picks the skeleton, error or empty state for every admin table.
- **Routes.** The router's defaults (`routing/router.ts`) show `RoutePending` for any loader or `beforeLoad`
  slower than 150 ms and hold it at least 300 ms. A route with chrome of its own sets `pendingComponent`:
  `/admin` renders `AdminPending`, the admin shell with a skeleton body; `_app` keeps `SessionPending`,
  but not for the chat, whose shell shows its own loading states until the session is known.
  The chat page stays mounted across `/` and `/s/:id`: it shows `ChatMessageSkeletons` while a Session loads, and
  its composer takes text but no send until then.
- **Tests** hold the request in the generated MSW handler (await a promise the test resolves, or
  `delay('infinite')`), assert the named loading region, then release it and assert the region is gone. For
  a key change, hold only the new key's request and assert the old content stays with `aria-busy="true"`.

---
paths:
  - 'apps/client/src/modules/admin/**'
---

# Admin

`modules/admin/` has one folder per tab (`audit`, `operations`, `overview`, `runs`, `sessions`, `usage`, `users`), each
with the module's usual layers (`components/`, `hooks/`, `stores/`, `utils/`, `types/types.ts`) and its `<Tab>Page.tsx`
at the tab's root. `AdminLayout.tsx` sits at the admin root because it composes every tab's right panel.

- **A tab imports no other tab.** What two tabs use lives in `admin/shared/` as one wrapper, hook or util, named
  `Admin*` (`AdminChoiceFilter`, `AdminDateFilter`, `AdminOwnerFilter`, `AdminSegmented`, `AdminSortMenu`), never a copy and
  never an `Audit*` or `User*` piece the others borrow. dependency-cruiser enforces it
  (`client-admin-tabs-isolated`, `client-admin-shared-not-tabs`).
- **Types split per tab** (`<tab>/types/types.ts`); a type two tabs read moves to `shared/types/types.ts`.
- **A piece a non-admin module also needs** goes to the app's `shared/`, not `admin/shared/`.
- A new admin page is a new tab folder: add it to both dependency-cruiser rules and to `adminNavigation.ts`.
- **A table page is the admin kit, not a copy.** `useAdminTableSearch(adminRoute<Search>(route))` gives `search`, `change` (restarts
  at the first page) and `paging`; `useUrlSelection` opens and closes a row through `selected` in the URL; a sortable column is
  one `AdminSortHeader` (its aria-label is `resources.admin.sort`); a list query is `pagedQuery(generatedOptions, select)` with
  `paginationConfig.adminPageSize`; cells take `RIGHT_CELL`, `LINK_CELL` and `AdminOwnerLink`, in Geist (the table sets `tabular-nums`). `AdminDataTable` takes the tab's copy as `text` (`title`, `empty`, `emptyHint`, `loadFailed`) and its nav `icon` for the empty state, and ends in
  `AdminTablePager`, hidden while there is nothing to page; a toolbar chip takes its look from `chipChrome`.
- **A table never scrolls sideways; its columns leave by priority.** A column definition says when with `meta: { priority }`: `low` goes first (beside an
  open panel, at 1024), `medium` on a phone, none stays. `columnClass` turns that into a container query on the table's own width, never the window's. A column
  that can leave must have its value in the detail panel, and a free-text column takes a `share` width class so its text is cut before the table outgrows its sheet. A sortable one also goes in the toolbar's `AdminSortMenu`, shown only while the table is that narrow. Test which columns carry which priority
  (`columnsWithPriority`); prove the hiding with a screenshot.
- **On a phone a table can be a list:** pass `renderPhoneRow` to `AdminDataTable` (Users does) and `AdminPhoneList` draws one button per row, at its own virtual row height.
- **A page's right panel is one entry in the `panels` map of `AdminLayout`**, reading `selected` from the URL; the transcript's panel
  comes from a route match, not the pathname. `useAdminTableSearch(route, { keepsSelection: false })` drops `selected` on a filter or page change.
  A route that opens it for a link takes `onEnter: openPanelOnEnter('selected')`, never its own `usePanelStore` call; the Usage panels let go of a
  pin with `useUnpin`.
- **Page chrome is shared.** `AdminPageTitle` goes into the sheet's header on desktop and takes the page's controls as `actions` (range switch, Refresh), never a hand-built title row;
  a right panel's label and value pairs are `AdminFacts`.
- **A filter row is `AdminToolbar`** (a labelled fieldset, never a copy of its classes); `AdminChoiceFilter` is generic over the
  search's value type, so no `as` cast; `withRetiredChoices(options, chosen)` keeps a Model gone from the catalog filterable.
- **A User read for a panel or chip is `useAdminUser(id)`**, idle without an id, never a bare `useGetUser`.
- **Figures and charts:** Overview and Model usage draw their figures as `AdminFigure`s in an `AdminFigures` row, the one on the chart raised.
  Overview's chart is a still picture, so `OverviewDayTable` gives a screen reader its numbers; Model usage has `UsageDayTable` behind "View as table".
  `UsageViewShell` draws a tab's read states and switches chart and table; `UsageDetailShell` is the right panel of a Model or an Agent.
- **A short, unpaged table** on Operations is `OperationsTable` (columns in, rows as children).
  Its large figures are `OperationsTile`, each with a breakdown from `queueBreakdown`; a worker that is not answering stays neutral, never red.
- **An Audit entry's detail is generic**: every key is a label and `auditDetailText` prints its value (a time formatted, a nested value as JSON), so a new
  action needs no code here.
- **The Runs panel states what the table may hide**: `RunFacts` (owner, Session, cost, Step count) sits above the shared `RunView`, which has the duration.

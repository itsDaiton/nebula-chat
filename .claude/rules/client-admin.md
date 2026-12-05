---
paths:
  - 'apps/client/src/modules/admin/**'
---

# Admin

`modules/admin/` has one folder per tab (`audit`, `operations`, `overview`, `runs`, `sessions`, `usage`, `users`), each
with the module's usual layers (`components/`, `hooks/`, `stores/`, `utils/`, `types/types.ts`) and its `<Tab>Page.tsx`
at the tab's root. `AdminLayout.tsx` sits at the admin root because it composes every tab's right panel.

- **A tab imports no other tab.** What two tabs use lives in `admin/shared/` as one wrapper, hook or util, named
  `Admin*` (`AdminChoiceFilter`, `AdminDateFilter`, `AdminOwnerFilter`, `AdminSegmented`, `ADMIN_BADGE`), never a copy and
  never an `Audit*` or `User*` piece the others borrow. dependency-cruiser enforces it
  (`client-admin-tabs-isolated`, `client-admin-shared-not-tabs`).
- **Types split per tab** (`<tab>/types/types.ts`); a type two tabs read moves to `shared/types/types.ts`.
- **A piece a non-admin module also needs** goes to the app's `shared/`, not `admin/shared/`.
- A new admin page is a new tab folder: add it to both dependency-cruiser rules and to `adminNavigation.ts`.
- **A table page's URL state is `useAdminTableSearch(route)`**: the search, `change` (restarts paging, keeps the open row),
  `select` (replaces the entry, opens the right panel) and `paging` for `AdminDataTable`. A sortable column is
  `AdminSortHeader` given the tab's route and defaults, never a per-tab header; the sort aria-label is `resources.admin.sort`.
- **Filters** sit in `AdminToolbar`, built from `AdminChoiceFilter` (typed by its values, so no casts), `AdminToggleChip`,
  `AdminSearchInput` (the caller names the box) and `AdminDateFilter`; a Model the catalog retired still filters through
  `withRetiredChoices`, and a multi-choice toggle is `toggleChoice`.
- **A table's query** is `pagedQueryOptions(generatedOptions, select)` with `paginationConfig.adminPageSize`; its cells take
  their classes from `ADMIN_CELL` and an owner is `AdminOwnerLink`.
- **Page chrome**: `AdminPageTitle` takes the row's controls as `actions` (a range switch, Refresh), and a right panel lists its
  label and value pairs with `AdminFacts`; a page writes neither by hand.

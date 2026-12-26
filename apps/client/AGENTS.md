# AGENTS.md — Frontend (`@nebula-chat/client`)

Conventions specific to the React SPA. See the [root AGENTS.md](../../AGENTS.md) for monorepo-wide commands, git workflow, and cross-cutting rules (no barrels, `type` not `interface`, arrow functions) that also apply here.

**Redesign mockups are required input, not optional reading.** Before writing any UI, follow
[docs/design/redesign](../../docs/design/redesign/README.md#required-steps-for-every-ui-ticket): fetch every
screenshot your ticket names from the Claude artifact "Nebula Redesign Mockups" and look at it. The
`require-redesign-shots` hook blocks `.tsx`/`.css` edits under `src/` until a session has read one. If the
artifact can't be loaded, stop and tell the user; never build the UI from the ticket text alone.

---

## Commands

Run from `apps/client` (or `pnpm --filter @nebula-chat/client run <cmd>` from the root):

```bash
pnpm dev        # Vite dev server on localhost:5173
pnpm build      # tsc + Vite build → build/
pnpm typecheck  # tsc --noEmit
```

Test commands are in [client-testing](../../.claude/rules/client-testing.md); monorepo-wide lint/format/build live in the [root AGENTS.md](../../AGENTS.md#commands).

---

## Directory Layout

`src/` is `main.tsx` / `App.tsx` (mounts TanStack Router's `RouterProvider`), `routeTree.gen.ts` (generated,
committed, never hand-edited), `resources.ts` (UI strings) and:

- `routes/` — TanStack Router file-based routes (`__root`, the `_app` guard layout holding `auth/*`, `device` (where an Admin approves a `nebula login`) and `settings` (a redirect to `/` that opens the Settings dialog),
  the pathless `_app/_chat` layout rendering `AppShell` and the one chat page of `index` and `s/$id`, which only name their path, and `_app/admin/*`, the admin dashboard behind its 2FA guard). `routing/` — router setup, `RootLayout`, search-param helpers.
- `libs/api/` — the axios instance and SSE fetch mutator (`client.ts`, `streamClient.ts`), the query client,
  and `generated/` (Orval output). `libs/auth/` — the better-auth client, the one auth entry point.
- `modules/<feature>/` — `admin`, `auth`, `chat`, `commandPalette`, `device`, `inspector`, `runs` (Run presentation shared by chat, Inspector and admin), `sessions`, `settings`. Each splits into `components/`, `hooks/`,
  `stores/`, `utils/` and `types/types.ts`, plus its page component. `chat/streaming/` holds the React-free
  send and reply stream helpers: Session creation and send, the SSE parser, the event reducer, the reconnect
  loop, reply edits and cache invalidations.
- `shared/` — cross-module `components/` (`ui/` holds the shadcn/ui base components, `layout/` the app shell, `charts/` our chart wrappers over TanStack Charts, never exposing its types),
  `hooks/`, `stores/`, `pages/`, `types/`, `config/`, `utils/`. `test/` holds the shared test helpers.
- `styles/` — the Tailwind entry: preflight, design tokens for light and dark, Geist fonts.

---

## Routing

The client routes with [TanStack Router](https://tanstack.com/router) and its file-based Vite plugin
([ADR-0025](../../docs/adr/0025-tanstack-router-replaces-react-router.md)). Routes are files in
`src/routes/`; the plugin writes `routeTree.gen.ts`, which is committed and excluded from lint, format,
coverage and knip. A route file only wires a page: the component lives in `modules/*/` as a `*Page.tsx`.

- **Adding a route.** Create the file under `routes/_app/` (`s/$id.tsx` is `/s/:id`), export
  `Route = createFileRoute('/_app/<path>')({ component })`, and run `pnpm dev` or `pnpm build` so the plugin
  regenerates the tree. Every path is typed: a link to a route that doesn't exist fails the typecheck.
- **Links and navigation.** `<Link to="/auth">`, `<Link to="/s/$id" params={{ id }}>` and
  `useNavigate()({ to: '/s/$id', params: { id } })`. There is no path-helper object; the literal path is
  the source of truth. Read a path param with `useParams({ strict: false })` from a component shared by
  several routes, or `getRouteApi('<route id>')` from a page that belongs to one.
- **Guards.** `routes/_app.tsx` is a pathless layout whose `beforeLoad` ensures the auth session
  (`sessionBootstrapOptions`, minting a Guest when there is none) before any page but the chat renders, and before
  any of them fetches. It also starts the model catalog request, so the picker rarely waits on it. A new guard (a Registered-only subtree) is another pathless
  layout with its own `beforeLoad` that throws `redirect({ to })`. `SessionOutlet` also holds the app back
  after a sign-out, which leaves the session stale until a Guest is re-minted.
- **The chat shell does not wait.** Production's API sleeps when idle and takes about a minute to wake, so `/` and `/s/:id` render at
  once. Their requests do wait: the guard calls `holdRequestsUntil` (`libs/auth/utils/sessionGate.ts`), and the axios, stream and better-auth
  clients await `sessionReady()` first; only `ensureSession` and the catalog's first try go past it. In the shell the User
  can be unknown (`useAuth().user` is null, neither Guest nor Registered): show nothing meant for either. While nothing answers, the bootstrap
  keeps trying for about two minutes; if it gives up, a toast says so and the shell and its draft stay.
- **Admin guard.** `routes/_app/admin/route.tsx` runs `requireTwoFactorAdmin` (`modules/admin/shared/utils/adminGuard.ts`):
  an Admin whose auth session passed 2FA gets `AdminLayout`; an Admin without it is redirected to `/` with Settings
  open on Security; everyone else gets the not-found page. Admin pages render inside `AppShell` through its
  `renderLeftPanel`, `renderRightPanel` and `hideRightPanel` slots, and a table page opens a row through
  `useUrlSelection` (`selected` in the URL). A page's table is `AdminDataTable` (TanStack Table v9, server paged, virtualized).
  The Audit log (`/admin/audit`) and Users (`/admin/users`) page keep their open row in the URL (`selected`), read by `AuditDetailPanel` and `UserDetailPanel`.
  The Model usage page (`/admin/usage`) keeps every choice in the URL (`metric`, `range`, `view`, `models`, `audience`, `pinned`); its right panel is `UsageDetailPanel` (a Model's day, or an Agent's on the `runs` metric tab), and the day it shows comes from `useUsageHoverStore`, set by the chart.
  The Runs page (`/admin/runs`) keeps its filters, sort, cursor and open Run in the URL (`status`, `user`, `from`, `to`, `sort`, `dir`, `cursor`, `selected`); its right panel is `RunDetailPanel`, which renders `RunView` with `audited`, so each opening is a fresh read and writes a `run.read` entry.
  The Operations page (`/admin/operations`) shows worker liveness and waiting and failed totals in tiles, then the Queues and Latest failed jobs (each linking to its Run); it reloads only on Refresh.
  The Sessions page (`/admin/sessions`) opens a transcript at `/admin/sessions/$sessionId` (`sessions_.$sessionId.tsx`, outside the table's route; not `$id`, which the shell header reads as a chat Session) that carries the table's search back; its right panel is `SessionMetaPanel`, and the one audited read goes through `useSessionRead`.
- **Loaders.** No route has one: a page's generated hooks fetch, retry and report their own data, and the page
  shows its own loading state. A loader would hold the navigation and own the first, unretried attempt.
- **Search params** are declared per route with a Zod schema as `validateSearch`, built from
  the `routing/searchParams.ts` builders so a malformed value never throws: `optionalSearchText` and `optionalSearchUuid`
  and `optionalSearchDay` fall back to absent, `optionalSearchError` to an unrecognised code (still an error),
  `optionalSearchEnum(values)` and `optionalSearchEnumList(values)` to absent for a value outside the list. TanStack
  JSON-parses each value (`?token=123` arrives as a number); the text builders turn a scalar back into text. The schema
  lives in its module (`modules/<module>/utils/<name>Search.ts`), the route file only passes it as `validateSearch`, the
  page's search type is `z.infer` of it, and an enum list derives from the module's own list (`SETTINGS_SECTIONS`, the
  generated Orval enums), never a hand copy. A page reads them with
  `getRouteApi('<route id>').useSearch()` (and writes them with that API's `useNavigate`), never by
  importing its route file.
- **Testing.** Page tests go through the URL: `renderRoute('/s/abc')` (`test/renderRoute.tsx`) boots the real
  router on memory history with the app's providers, a fresh query client and MSW. It seeds the session
  bootstrap so the guard passes; `renderRoute(path, { seedSession: false })` lets the guard run (see
  `routing/tests/guard.test.tsx`). A component that only links or reads the route uses `renderInRouter(ui)`.

## Imports, barrels and types

The root rules apply (`@/` alias only, no barrels, `type` not `interface`, arrow functions). Frontend specifics:

- `@/` maps to `apps/client/src/`. Check every import in a file you touch and fix any relative path.
- Import from the defining file, e.g. `@/libs/api/client`. Never add an `index.ts` re-export; Orval's
  generated ones are the only tolerated barrels.
- All types live in `types/types.ts` under their module or `shared/` — none inline in hooks, stores or
  components — and are imported with `import type`.
- Never write `'use client'`: this is a Vite SPA, not Next.js.

## Sizes and corners

Text and corners come only from the scale in `styles/globals.css`, which replaces Tailwind's own steps: `text-2xs` 11,
`text-xs` 12, `text-sm` 13, `text-base` 14, `text-lg` 16, `text-xl` 20, `text-2xl` 32 (the greeting on a phone and the CLI sign-in code) and
`text-3xl` 44 px; `rounded-sm` 6 (small marks), `rounded-md` 10 (controls, rows), `rounded-lg` 14 (cards inside a surface),
`rounded-xl` 20 px (sheets, dialogs, menus, composer) and `rounded-full`. ESLint refuses an arbitrary size or radius; the
one exception is the Transcript, whose size is computed from `--transcript-scale`.

## Topic rules

Each topic lives in a path-scoped rule under [`.claude/rules/`](../../.claude/rules/). Claude Code loads one
when it reads a matching file; any other agent opens the file when it works in that area.

| Rule                                                                      | Covers                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [client-routing](../../.claude/rules/client-routing.md)                   | TanStack Router files, guards, loaders, search params              |
| [client-state](../../.claude/rules/client-state.md)                       | react-query, Zustand, auth state, chat streaming                   |
| [client-components](../../.claude/rules/client-components.md)             | One component per file, shadcn/ui, `resources.ts` strings          |
| [client-data-states](../../.claude/rules/client-data-states.md)           | Skeletons, kept data on refetch, route pending UI                  |
| [client-loading-states](../../.claude/rules/client-loading-states.md)     | `loading` on buttons and menu items that fire a mutation           |
| [client-forms](../../.claude/rules/client-forms.md)                       | react-hook-form with zod, `AuthForm`                               |
| [client-formatting](../../.claude/rules/client-formatting.md)             | Dates, numbers, money, durations through `shared/utils/format/`    |
| [client-admin](../../.claude/rules/client-admin.md)                       | One folder per admin tab, `admin/shared/`, no tab-to-tab imports   |
| [client-modules](../../.claude/rules/client-modules.md)                   | One owner per concept, shared pieces in `shared/`, the access rule |
| [client-hooks](../../.claude/rules/client-hooks.md)                       | Thin hooks over stores and queries                                 |
| [client-use-effect](../../.claude/rules/client-use-effect.md)             | No `useEffect`, and what to use instead                            |
| [client-shared-utilities](../../.claude/rules/client-shared-utilities.md) | `@nebula-chat/errors`, server config, pagination                   |
| [client-env](../../.claude/rules/client-env.md)                           | `VITE_API_URL`, `VITE_ENABLE_DEVTOOLS`                             |
| [client-testing](../../.claude/rules/client-testing.md)                   | Frontend test commands, MSW, `renderRoute`                         |

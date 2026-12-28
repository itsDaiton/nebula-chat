---
paths:
  - 'apps/client/src/routes/**'
  - 'apps/client/src/routing/**'
  - 'apps/client/src/test/renderRoute.tsx'
---

# Routing

The client routes with [TanStack Router](https://tanstack.com/router) and its file-based Vite plugin
([ADR-0025](../../docs/adr/0025-tanstack-router-replaces-react-router.md)). Routes are files in
`src/routes/`; the plugin writes `routeTree.gen.ts`, which is committed and excluded from lint, format,
coverage and knip. A route file only wires a page: the component lives in `modules/*/` as a `*Page.tsx`.

- **Adding a route.** Create the file under `routes/_app/` (under `routes/_app/_chat/` the layout renders the chat page itself, so moving from `/` to `/s/:id` never remounts it; `s/$id.tsx` is `/s/:id`), export
  `Route = createFileRoute('/_app/<path>')({ component })`, and run `pnpm dev` or `pnpm build` so the plugin
  regenerates the tree. Every path is typed: a link to a route that doesn't exist fails the typecheck.
- **Links and navigation.** `<Link to="/auth">`, `<Link to="/s/$id" params={{ id }}>` and
  `useNavigate()({ to: '/s/$id', params: { id } })`. There is no path-helper object; the literal path is
  the source of truth. Read a path param with `useParams({ strict: false })` from a component shared by
  several routes, or `getRouteApi('<route id>')` from a page that belongs to one.
- **Guards.** `routes/_app.tsx` is a pathless layout whose `beforeLoad` ensures the auth session
  (`sessionBootstrapOptions`, minting a Guest when there is none) before any page but the chat renders, and before
  any of them fetches. A new guard (a Registered-only subtree) is another pathless
  layout with its own `beforeLoad` that throws `redirect({ to })`. `SessionOutlet` also holds the app back
  after a sign-out, which leaves the session stale until a Guest is re-minted.
- **The chat shell does not wait.** Production's API sleeps when idle and takes about a minute to wake, so `/` and `/s/:id` render at
  once. Their requests do wait: the guard calls `holdRequestsUntil` (`libs/auth/utils/sessionGate.ts`), and the axios, stream and better-auth
  clients await `sessionReady()` first; only `ensureSession` and the catalog's first try go past it. In the shell the User
  can be unknown (`useAuth().user` is null, neither Guest nor Registered): show nothing meant for either. While nothing answers, the bootstrap
  keeps trying for about two minutes; if it gives up, a toast says so and the shell and its draft stay.
  The toast, the account area and the Sessions list each offer a retry through `reconnect` (`useReconnect` in a component), which
  tries for a session and then reloads every query that failed.
- **Admin guard.** `routes/_app/admin/route.tsx` (`/admin`) runs `requireTwoFactorAdmin`
  (`modules/admin/shared/utils/adminGuard.ts`) in `beforeLoad`: an Admin whose auth session passed 2FA gets `AdminLayout`; an
  Admin without it is redirected to `/` with Settings open on Security; everyone else gets `notFound()`. `/admin` is the Overview (`range` and `figure` in the URL, no right panel). A new admin
  page is a child route here, listed in `modules/admin/shared/utils/adminNavigation.ts`; the `panels` map in `AdminLayout.tsx` decides whether
  a page has a right panel and its toggle. `/admin/users` holds its search, `status` list, sort, cursor and the open
  User (`selected`) in the URL; `UserDetailPanel` reads `selected`, so a link opens the same detail.
- **Device guard.** `routes/_app/device.tsx` (`/device?user_code=…`) runs `requireSignedIn`
  (`modules/device/utils/deviceGuard.ts`): a Guest is redirected to `/auth?device=<code>`, and `useIdentityChange`
  returns a sign-in made there to `/device` with the code. The page itself explains why a non-Admin, or an Admin
  whose auth session has not passed 2FA, cannot approve.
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

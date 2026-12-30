---
paths:
  - 'apps/client/src/**/tests/**'
  - 'apps/client/src/test/**'
  - 'apps/client/vitest.config.ts'
  - 'apps/client/tsconfig.app.json'
---

# Testing

The monorepo-wide rules live in the root [`AGENTS.md`](../../AGENTS.md#testing) and
[ADR-0008](../../docs/adr/0008-vitest-unit-testing-with-an-enforced-coverage-gate.md). Frontend specifics:

```bash
pnpm frontend test             # vitest run
pnpm frontend test:watch
pnpm frontend test:coverage
```

- **Environment is `jsdom`**, not `happy-dom` — the Base UI components lean on layout and `matchMedia` APIs
  where happy-dom has gaps.
- **The pool is `vmForks`**: one jsdom per worker, with a fresh window and module graph per file. Test code runs in
  a VM realm, so an object Node built fails `instanceof` against the page's global (assert its shape instead), and a
  Node global that jsdom lacks has to be added, as `@/test/webStreams` does for msw. Coverage is `istanbul`, because
  v8's cost grows with every file a VM worker runs.
- **A table of codes or rules is tested in its own unit test, never row by row through a page.** A page render costs up to a
  second; the page keeps one wiring test (`runAuthRequest.test.ts` owns the codes, `PasswordSetting` shows one).
- **Paste long values** (`userEvent.paste`) unless typing is the behavior: each typed character is a render.
- **React Testing Library for components.** Query by role and accessible name, never by test id or class.
  If a component is hard to query by role, that is usually an accessibility bug worth fixing rather than a
  reason to reach for `container.querySelector`.
- **Mock HTTP with the MSW handlers Orval generates, never with a hand-written URL and never by stubbing
  the hooks.** `orval.config.ts` sets `mock.generators: [{ type: 'msw' }]`, so every documented success
  response has a handler beside the client (`src/libs/api/generated/**/**.msw.ts`) built from the same
  OpenAPI document the backend emits:

  ```ts
  server.use(getListSessionsMockHandler({ sessions, nextCursor: null, hasMore: false }));
  ```

  The generated handlers match any origin, which is what keeps `http://localhost:3000` out of tests. Three
  things have no usable generated handler: failure responses (Orval emits only the documented success),
  `/api/streams/:streamId` (its handler returns a plain string, not SSE frames; `mockReplyStream` in
  `@/test/chat` serves real frames) and better-auth's `/api/auth/*`. Their
  routes live in `@/test/api`, the one place route strings are written; `@/test/auth` holds the auth
  fixture and handlers (`aSession` (pass `image` for a Profile image), `mockGetSession`, `mockAnonymousSignIn`, `mockEmailSignIn`,
  `mockEmailSignUp`, `mockTwoFactorSignIn` (a sign-in held back for a second factor), `mockBackupCodeVerify`,
  `mockRestoreAccount`, `mockSocialSignIn` (its redirect is a hash change to `providerConsentUrl()`, the one
  navigation jsdom performs), `mockSignOut`, `mockRequestPasswordReset`, `mockResetPassword`, `mockChangePassword`, `mockUpdateUser`, `mockRevokeSessions`, `mockDeleteUser`, `mockListAccounts`,
  `mockSendVerificationEmail`, `aDeviceRequest` with `mockDeviceRequest`, `mockDeviceApprove` and `mockDeviceDeny` for the CLI device page) plus `refreshSession`, which refetches better-auth's module-level session
  store after a render, and `holdSession`, which serves a session and waits until that store holds it, and `resetSession`, which puts the store back to loading so a test can hold the session request (call `refreshSession` after the render to start it). Regenerate with `pnpm frontend generate:api` after any backend change.

- **The model catalog is served by default.** The shared MSW server starts with `getGetModelCatalogMockHandler(testCatalog)`
  (`@/test/models`), because the picker, the Inspector and the Message meta row all read `GET /api/models`.
  A test that needs another catalog, a slow one or a failure overrides it with `server.use(...)`
  (`mockApiError('get', API_ROUTE.models, 500)`).

- **The Live channel is served by default too**, by a handler that never sends. A test that plays the server stubs the socket with
  `stubWebSocket` (`modules/live/tests/fakeWebSocket.ts`).

- **Upload a file with `aSendableFile` (`@/test/files`)**, not `new File(...)`: vitest's bridge from jsdom's
  Blob to Node's fetch fails on this jsdom (and on Node 26 even Node's own Blob goes through it), so a Blob
  body never reaches an MSW handler. It is a byte array carrying a File's `name`, `type` and `size`.

- **Build a Run with `aRun` and `aStep` (`@/test/runs`)**: the partial Run of `run-finished.png` (nine Steps, the
  critic failed in turn 2), with `RUN_ID`, for the generated `getGetRunMockHandler`.

- **Build a Metered user's allowance with `aMeteredAllowance` (`@/test/allowance`)**: `remaining` of
  `limit` (10 by default) left, with `used` derived, for the generated `getGetMessageAllowanceMockHandler`.

- **One test file per source file, in a `tests/` folder beside it**: `ChatInput.tsx` is tested by
  `components/tests/ChatInput.test.tsx`. Never group several modules into one file.
- **`tsconfig.app.json` declares the Vitest and testing-library types.** The build runs `tsc -b` over
  `include: ["src"]`, so tests are typechecked — without those `types` entries the build fails
  on `describe` and `expect`.
- **Test a page through the router with `renderRoute(path)` (`@/test/renderRoute`)**: it boots the app's
  real router on a memory history at `path`, with the root route's providers, a fresh query client (also
  returned) and MSW. The session bootstrap is marked done (`seedSession: false` lets the guard run), so
  serve the session yourself (`holdSession`, `mockGetSession`). It is async (`await renderRoute(...)`) and
  returns the `router`, whose `router.state.location` asserts where a navigation landed. A component that
  only links or reads the route uses `renderInRouter(ui)` instead (it mounts the same providers as `renderWithProviders`, tooltips included).
- **Stub the viewport with `stubViewport(desktop)` and `stubLayoutSizes()` (`@/test/viewport`)**: the `matchMedia` answer
  `useIsDesktop` reads, and the jsdom sizes a virtualized table needs; never a copy in a page test. A module's own
  test helpers live in its `tests/` folder (`admin/shared/tests/adminPage.tsx`'s `setUpAdminPageTests`,
  `admin/users/tests/userActions.tsx`), not in `src/test/`, which holds only what two modules' tests share.
- **Render a component with `renderWithProviders(ui)` (`@/test/render`)**: the app's own providers (query
  client, theme, tooltips) without a router; `renderRoute` renders through it.
- **Render inside a fresh query client.** `renderWithProviders` and `renderHookWithQueryClient` (`@/test/render`)
  each create one per test with retries off, so no cached response leaks between tests and a failure
  surfaces at once. Pass your own `queryClient` to prime or inspect the cache, e.g. assert an invalidation
  with `queryClient.getQueryState(key)?.isInvalidated`.
- **Hooks and pages are the highest-value targets.** Drive query hooks and the components that use them
  through MSW rather than stubbing the generated hooks. Zustand stores are module-level singletons, so
  reset state between tests rather than relying on fresh imports.
- **Coverage-excluded**: `src/libs/api/generated/**` (Orval output) and
  `src/routeTree.gen.ts` (router plugin output).
  Everything else faces the 80% bar.
- **Query like a user, not like the markup.** By role, name or text; never by a library's `data-slot`, a class name, a
  `data-testid` the component carries only for the test, or `.closest('div')!.parentElement!` depth. A count of
  placeholders is the exact configured number, never `> 0`.
- **Never test a prop passing through** (a `role` that renders because React spread it) or that a wrapper called
  `toast.error`: assert what the user sees.

# AGENTS.md

Monorepo-wide habits: commands, git workflow, and cross-cutting rules. Package conventions live in
each package's own file — read the one you're about to touch:

- [apps/client](./apps/client/AGENTS.md) — React, TanStack Query, Zustand, shadcn/ui on Tailwind
- [apps/server](./apps/server/AGENTS.md) — Fastify, Drizzle, Zod
- [apps/worker](./apps/worker/AGENTS.md) — every LLM reply and background job (BullMQ, Redis Streams)
- [apps/cli](./apps/cli/AGENTS.md) — the `nebula` operator CLI

The server, client and worker keep their topic conventions (error handling, Drizzle, forms, env and so on) in
path-scoped rules under [`.claude/rules/`](./.claude/rules/), one `<app>-<topic>.md` each. Claude Code loads a rule
when it reads a matching file; each package's `AGENTS.md` links every rule for other agents. The shared libs have `libs-<topic>.md` rules
the same way ([libs-contracts](./.claude/rules/libs-contracts.md): every value two processes agree on has one owner; [libs-layers](./.claude/rules/libs-layers.md): which lib and app may import which lib; [libs-auth](./.claude/rules/libs-auth.md): auth.ts is config only).

Domain vocabulary: [GLOSSARY.md](./GLOSSARY.md). `docs/` is written for people (`docs/adr/` aside): for context
read the code instead, and open one only to correct what your change made wrong.
Local setup and env files: [docs/getting-started.md](./docs/getting-started.md). Notes for agents only live in `.claude/docs/`, never in `docs/`.

## Commands

```bash
pnpm install
pnpm run lint:fix && pnpm run format           # after every code change; builds the libs first (type-aware rules); zero warnings
pnpm run lint                                  # uncached, as in CI: `lint:fix` re-lints edited files only, so run this after changing a type others use
pnpm turbo run typecheck --filter=<pkg>        # builds workspace libs (dist/*.d.ts) first
pnpm turbo run test                            # every package (or `pnpm backend|frontend|worker test`)
pnpm turbo run test --output-logs=errors-only  # same, printing only failing tasks' logs
pnpm knip                                      # on demand: after deleting/moving files or changing exports
pnpm deps:check                                # import boundaries across apps, libs and scripts (.dependency-cruiser.cjs); CI fails on new ones
pnpm deps:baseline                             # after fixing a known violation, shrink the baseline
pnpm repo:check                                # barrels, test placement, env examples, doc links, rule globs, append-only migrations
pnpm deps:graph apps/server/src/modules        # an area's import graph as Mermaid
pnpm catalog:stamp                             # after editing a catalog, an Agent's JSON or its prompt (docs/catalogs.md)
pnpm setup:env                                 # writes the four .env files from their examples; never overwrites
podman compose up -d                           # PostgreSQL :5332, Redis :6380
pnpm db:migrate && pnpm dev                    # migrations, then server, worker and client together
```

Don't add `// eslint-disable` unless unavoidable, and say why. Never hand-edit generated code (Orval output).
`main` is Knip-clean: a finding is yours — delete the dead code or drop the `export`.

## Git

- Never commit to `main`. One logical change per branch, then a PR against `main`.
- Branch: `type/<slug>`, or `type/neb-<n>-<slug>` for a ticket.
- **Only `feat` and `fix` (and `feat!`/`fix!`).** Release Please ignores every other type, so the work
  would merge and never release. `fix` is the default (bugs, deps, tooling, CI, docs, refactors);
  `feat` is new user-visible capability; `!` is a real breaking change to a released surface.
- Scope names the Release Please component: `client`, `server`, `worker`, `cli`, `contracts`, `db`,
  `errors`, `openapi` — or none for root tooling/docs. The bump is decided from changed paths,
  not the scope.
- Squash-merge is the default, so the **PR title is the commit Release Please parses**. Subject under 72 chars.
- PR body: the `pr` skill's template (Summary, Evidence, Merge Danger), plus `Closes #NN` and any ADR link.

### Tickets

A GitHub issue is ticket `NEB-<issue-number>`. The issue title is the PR title:
`type(scope): NEB-<n> summary` (no colon after the ID; no ID for ad-hoc work). `Closes #NN` closes the
ticket — GitHub keys off the bare number, not the `NEB-` alias. Prefer one PR per ticket.
No `<` or `>` in issue or PR titles: Release Please drops every release after the first when one reaches
the notes (write `@nebula-chat/app-name`, not `@nebula-chat/<app>`).

## Testing

A PR that changes behavior ships tests at the seams that behavior crosses — not a test per file. The
`tdd` skill defines good tests and seams, `prune-tests` what a test must guard; [ADR-0008](./docs/adr/0008-vitest-unit-testing-with-an-enforced-coverage-gate.md)
records the rest.

- Vitest in every package, config per package. Unit tests only: no live database or network.
- One test file per source file, named after it, in a `tests/` folder beside the code
  (`hooks/useX.ts` → `hooks/tests/useX.test.ts`). Tests hold their own assertions.
- Tests run against built libs; never alias `@nebula-chat/*` to `libs/*/src`.
- 80% coverage gate. Below the bar, exclude a file with no behavior in the package's
  `coverage-exclude.json` (vitest and Sonar both read it) — never lower a threshold.
- Never fix a failing test by skipping, deleting or weakening it.

## Cross-cutting conventions

- `type`, never `interface`.
- `const` arrow functions, never `function` declarations.
- **Folders carry the meaning, file names stay short:** `app/feature/category/subcategory/file.ts`, never `app/longFeature/longFileName.ts`.
  A name is one or two words and never repeats a folder above it. Reach for a subfolder before a longer name.
  - Server, worker, CLI and libs: camelCase with no suffix (`chat/allowance/spend/service.ts`, `runs/stores/waiting/store.ts`).
  - Client: PascalCase components (`twoFactor/BackupStep.tsx`), `useX` hooks, camelCase everything else (`stores/favorites.ts`).
  - kebab-case only in shadcn `ui/` files, client routes and scripts.
- No barrel `index.ts` in apps. The only exceptions are generated files and the single `src/index.ts`
  public surface of each `libs/*` package.
- No relative imports: `@/*` in the client, `@server/*` in the server, `@worker/*` in the worker.
- All app and lib code is held to strict lint rules ([ADR-0043](./docs/adr/0043-lint-rules-against-agent-mistakes.md)): no branch the
  types rule out, no `!`, no double cast, every union case handled, complexity at most 10. Fix the type at its source; a double cast that
  cannot be avoided carries an `eslint-disable-next-line` with its reason. States that exclude each other are a discriminated union.
- Comments are one line, two at most, and say only what the code can't: the reason, constraint or gotcha.
  No JSDoc blocks restating a name or type, no `@param`/`@returns`. History goes in the commit, cross-file
  rationale in an ADR. The edit hook flags blocks of three or more lines.
- Layouts in docs list folders with a one-line purpose, not individual files.
- Diagrams are Mermaid in Markdown, never exported images — see [.claude/docs/diagrams.md](./.claude/docs/diagrams.md).

## New lib under `libs/`

In order: add `libs/<name>/.gitignore` (`dist/`, `node_modules/`); add the package to
`release-please-config.json`; create the `lib:<name>` GitHub label;
add it to `LIB_LAYERS` in `.dependency-cruiser.cjs` and to [libs-layers](./.claude/rules/libs-layers.md). Give it exactly one `src/index.ts`.

## Keep docs true

The PR that changes something updates what describes it. The README, setup guides and screenshots are what a newcomer sees first, so they count as part of the change.

| When you change                                                      | Update in the same PR                                                                                                                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A convention, module layout or architecture                          | The relevant `AGENTS.md` or `.claude/rules/` file (and its `paths:` globs when a folder moves), the Mermaid diagrams that draw the area, and any skill that references it |
| What the product is, or how it is introduced                         | The opening lines of `README.md` and `GLOSSARY.md`, and the description in the root `package.json` and `apps/client/index.html`                                           |
| Vocabulary, or a hard-to-reverse decision                            | `GLOSSARY.md`, or a record in `docs/adr/`                                                                                                                                 |
| How a screen looks, a colour token or the icon                       | [docs/design.md](./docs/design.md), `media/` and every copy of the icon ([client-media](./.claude/rules/client-media.md), `refresh-media` skill)                          |
| A feature a User can see: added, removed or renamed                  | `README.md`, if its feature list, Run diagram or picture no longer holds                                                                                                  |
| Setup: a script, port, container, tool version or a required env var | `.env.example`, `scripts/setup-env.ts`, [docs/getting-started.md](./docs/getting-started.md), and the quick starts in `README.md` and `CONTRIBUTING.md`                   |
| Deployment: `render.yaml`, a production env var, domains or proxies  | [docs/self-hosting.md](./docs/self-hosting.md)                                                                                                                            |
| A check, the PR title format or the contribution flow                | `CONTRIBUTING.md` and `.github/PULL_REQUEST_TEMPLATE.md`                                                                                                                  |
| A rate limit                                                         | [docs/rate-limits.md](./docs/rate-limits.md)                                                                                                                              |
| A Model in the catalog                                               | [docs/model-catalog.md](./docs/model-catalog.md)                                                                                                                          |
| An Agent, its JSON or its prompt                                     | [docs/agent-catalog.md](./docs/agent-catalog.md)                                                                                                                          |
| Operator CLI usage, or an MCP server                                 | [apps/cli/AGENTS.md](./apps/cli/AGENTS.md), or [.claude/docs/mcp-servers.md](./.claude/docs/mcp-servers.md)                                                               |

Introduce Nebula Chat as an AI platform for Agents, never as a chat app: chat is one way to use it. Claim only what ships today.

`docs/`, `README.md` and `CONTRIBUTING.md` are public: no private notes, account names, internal hosts or links only the maintainer can open.

# Contributing to Nebula Chat

Thanks for helping out. Bug reports, ideas, docs fixes and code are all welcome.

- **Found a bug or have an idea?** [Open an issue](https://github.com/itsDaiton/nebula-chat/issues/new/choose).
- **Small fix?** Send a pull request straight away.
- **Bigger change?** Open an issue first, so we agree on the approach before you spend time on it.
- **Security problem?** Don't open an issue. Follow [SECURITY.md](./SECURITY.md).

Everyone taking part follows the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Set up

Fork and clone the repo, then follow [Getting started](./docs/getting-started.md). The short version:

```bash
pnpm install
pnpm setup:env
docker compose up -d --wait
pnpm db:migrate
pnpm dev
```

You need no API key to run the tests, or to work on anything but real replies: `MOCK_MODE=only`
([setup](./docs/getting-started.md#without-an-llm-key)) answers Direct replies from a script.

## Find your way around

| Folder        | What it is                                                               |
| ------------- | ------------------------------------------------------------------------ |
| `apps/client` | The React app                                                            |
| `apps/server` | The Fastify API: auth, history, streaming replies to the browser         |
| `apps/worker` | Every model call, Run and background job                                 |
| `apps/cli`    | `nebula`, the operator CLI                                               |
| `libs/*`      | Code the apps share: database, auth, contracts, errors, Redis, telemetry |
| `docs/adr`    | Why things are the way they are                                          |

[Architecture](./docs/architecture.md) shows how they fit together, and the [Glossary](./GLOSSARY.md) defines the words used in the code.
The conventions are in [AGENTS.md](./AGENTS.md) and each app's own `AGENTS.md`. They are written so that people and coding agents can
both follow them.

## Make the change

1. Branch from `main`: `fix/short-description` or `feat/short-description`.
2. Keep it to one logical change.
3. Add or update tests for behaviour you change. Tests sit in a `tests/` folder beside the code, and never need a live database or network.
4. Update the docs your change makes wrong; [AGENTS.md](./AGENTS.md#keep-docs-true) lists what goes with what. If it changes how the app in the README
   screenshots looks, retake them, or say so in the PR and a maintainer will.
5. Before you push:

   ```bash
   pnpm run lint:fix && pnpm run format
   pnpm turbo run typecheck test --output-logs=errors-only
   ```

If you changed an API route or schema, also run `pnpm generate:api` and commit the result. If you changed the database schema, run
`pnpm --filter @nebula-chat/db db:generate` and commit the migration. A decision that is hard to reverse gets a short record in
`docs/adr/`, from [the template](./docs/adr/template.md).

## Open the pull request

The PR title becomes the commit and the changelog entry, so CI checks its format:

```text
fix(client): keep the draft when a send fails
feat(server): export a Session as Markdown
```

- Use `feat` for something users can newly do, and `fix` for everything else, docs and tooling included. No other type is released.
- The scope is optional: `client`, `server`, `worker`, `cli`, or a lib's name.
- Stay under 72 characters, without `<` or `>`.
- Issues are numbered `NEB-<issue number>`. If your PR closes one, write `fix(client): NEB-123 keep the draft…` and add `Closes #123` to the body.

CI runs lint, type checks, tests with an 80% coverage gate, and a few repo checks. Nothing there needs secrets, so it works from a fork.
A maintainer reviews, squash-merges and releases.

## Using AI tools

Fine by us; the repo ships its own setup for coding agents in `.claude/`. You are still the author: read what you submit, run it, and be
ready to explain it.

## License

Contributions are licensed under the [MIT License](./LICENSE).

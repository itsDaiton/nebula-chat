# Getting started

Run Nebula Chat on your own machine.

## What you need

- **Node.js 26.** The exact version is in `.nvmrc`; with [nvm](https://github.com/nvm-sh/nvm), run `nvm install`.
- **pnpm 12.** Node 26 no longer ships Corepack, so install it with npm: `npm install -g pnpm@12.10.0`.
- **Docker or Podman**, for PostgreSQL and Redis. The commands below use `docker compose`; `podman compose up -d` works too.
- **An [OpenAI API key](https://platform.openai.com/api-keys)**, for the replies. An
  [Anthropic key](https://platform.claude.com/settings/keys) works for direct chat, but Runs need OpenAI because
  [every Agent uses an OpenAI model](./agent-catalog.md).

## Set up

1. Get the code and install it:

   ```bash
   git clone https://github.com/itsDaiton/nebula-chat.git
   cd nebula-chat
   pnpm install
   ```

2. Create the `.env` files. This fills in the local addresses and random secrets, and never overwrites a file you already have:

   ```bash
   pnpm setup:env
   ```

3. Open `apps/worker/.env` and set your key:

   ```env
   OPENAI_API_KEY=sk-...
   ```

4. Start PostgreSQL and Redis, then create the tables:

   ```bash
   docker compose up -d --wait
   pnpm db:migrate
   ```

5. Start the server, the worker and the client together:

   ```bash
   pnpm dev
   ```

| Open                           | For                       |
| ------------------------------ | ------------------------- |
| <http://localhost:5173>        | The app                   |
| <http://localhost:3000/docs>   | The API docs              |
| <http://localhost:3001/health> | The worker's health check |

Next time you only need `docker compose up -d` and `pnpm dev`. After pulling changes, run `pnpm install` and `pnpm db:migrate` first.

## Without an LLM key

Set `MOCK_MODE=only` in both `apps/server/.env` and `apps/worker/.env`. Every Direct reply then comes from a script, calls no provider and
costs nothing. Runs have no scripts yet, so they are refused. Production does not start with this setting.

## Without an email provider

You can sign up locally with any address. The verification email fails and the server logs the error, so mark the account as
verified yourself:

```bash
docker compose exec db psql -U postgres -c "update users set email_verified = true where email = 'you@example.com'"
```

Then sign out and in again. Until an account is verified it has the same limit as a Guest: 10 messages, set by
`GUEST_MESSAGE_ALLOWANCE` in `apps/server/.env`.

## Become an Admin

The admin dashboard needs a verified account with two-factor authentication, which you turn on in Settings → Security.

1. Set `OPERATOR_TOKEN` in `apps/server/.env` to a random value of 32 characters or more, for example from `openssl rand -hex 32`.
   The server restarts by itself.
2. Grant the role with the operator CLI, using the same token:

   ```bash
   pnpm nebula profile add local --url http://localhost:3000
   ```

   ```bash
   NEBULA_OPERATOR_TOKEN=your-token pnpm nebula admins grant you@example.com
   ```

## Optional services

The app runs without any of these. The `.env.example` files describe every setting.

| Service                      | What it adds                                                           | Where                                                         |
| ---------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| [Resend](https://resend.com) | Real verification and password reset emails                            | `RESEND_API_KEY`, `EMAIL_FROM` in the server's `.env`         |
| [Tavily](https://tavily.com) | Web search without the keyless rate limit                              | `TAVILY_API_KEY` in the worker's `.env`                       |
| Google and GitHub sign-in    | Social sign-in ([setup](./auth.md))                                    | `GOOGLE_CLIENT_*`, `GITHUB_CLIENT_*` in the server's `.env`   |
| Supabase Storage             | Profile image uploads ([setup](./self-hosting.md#profile-images))      | `SUPABASE_*`, `PROFILE_IMAGE_BUCKET` in the server's `.env`   |
| Own keys                     | Users can save their own provider key ([setup](./own-key-rotation.md)) | `OWN_KEY_*` in the server's and worker's `.env`               |
| Grafana                      | Logs and traces on your machine ([setup](./logging.md))                | `docker compose --profile observability up -d`, then `OTEL_*` |

## Troubleshooting

**The worker says at least one LLM key must be set.** Add the key to `apps/worker/.env` and save, or go [without one](#without-an-llm-key). The worker restarts by itself.

**Replies never start.** Check that the worker answers on <http://localhost:3001/health>, and read its lines in the `pnpm dev` output. A
wrong API key or an account without credit shows up there.

**`password authentication failed`, or a Redis `WRONGPASS` error.** PostgreSQL keeps the password it was first created with. If you deleted
and recreated the `.env` files, recreate the containers too. This deletes your local data:

```bash
docker compose down -v
```

**A port is already in use.** The app needs 5173, 3000, 3001, 5332 and 6380. Stop whatever is using the port, then start again.

**`no exported member` when type checking.** The shared libs need a rebuild after a pull: `pnpm build:libs`.

**Sign-up fails to check the password.** The server looks new passwords up in the Have I Been Pwned list, which needs internet access.

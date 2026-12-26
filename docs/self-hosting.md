# Self-hosting

What it takes to run your own Nebula Chat for other people. To try it on your machine, use [Getting started](./getting-started.md) instead.

## What you deploy

| Part   | What it is                                            | Needs                                                      |
| ------ | ----------------------------------------------------- | ---------------------------------------------------------- |
| Client | Static files from `apps/client`                       | Any static host that serves `index.html` for unknown paths |
| Server | The Node API, `apps/server`                           | PostgreSQL, Redis, [Resend](https://resend.com) for email  |
| Worker | The Node process that calls the models, `apps/worker` | The same PostgreSQL and Redis, an LLM key                  |

Redis must run with `maxmemory-policy noeviction`: it holds the job queue, and an evicted key is a lost reply.

**Use one domain.** Browsers send the sign-in cookie only when the client and the API share a domain, such as `chat.example.com` and
`api.example.com`. Two `onrender.com` subdomains do not count as sharing one ([why](./auth.md)).

## Deploy to Render

[`render.yaml`](../render.yaml) describes all three services, on the free plan.

1. Fork the repository, and create a PostgreSQL and a Redis database wherever you like.
2. In Render, choose **New → Blueprint** and pick your fork.
3. Set the variables below on each service.
4. Add your custom domains to the client and the server.
5. Deploy. The server's build runs the database migrations.

Automatic deploys are off in the blueprint. The `deploy-*` workflows start one after each release if you add the deploy hook URLs to your
fork's Actions secrets as `RENDER_SERVER_DEPLOY_HOOK`, `RENDER_WORKER_DEPLOY_HOOK` and `RENDER_CLIENT_DEPLOY_HOOK`. Otherwise deploy from
Render's dashboard.

On another host, run the build and start commands from `render.yaml`. They include the database migrations, which must finish before the
new server starts.

## Configure it

The `.env.example` file in each app describes every setting. These are the ones a deployment must have.

**Server**

| Variable                       | Value                                                                     |
| ------------------------------ | ------------------------------------------------------------------------- |
| `NODE_ENV`                     | `production`                                                              |
| `BETTER_AUTH_URL`              | The API's address, `https://api.example.com`                              |
| `CLIENT_URL`                   | The app's address, `https://chat.example.com`                             |
| `WORKER_URL`                   | The worker's address                                                      |
| `BETTER_AUTH_SECRET`           | At least 32 random characters, for example from `openssl rand -base64 32` |
| `DATABASE_URL`, `REDIS_URL`    | Your databases                                                            |
| `RESEND_API_KEY`, `EMAIL_FROM` | A Resend key, and a sender on a domain you verified there                 |

**Worker**

| Variable                    | Value                                                       |
| --------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`                  | `production`                                                |
| `DATABASE_URL`, `REDIS_URL` | The same databases                                          |
| `OPENAI_API_KEY`            | Needed for Runs. `ANTHROPIC_API_KEY` adds the Claude models |
| `TAVILY_API_KEY`            | Web search in Runs                                          |

**Client** (read when it is built, so rebuild after a change)

| Variable          | Value                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| `VITE_API_URL`    | The API's address                                                      |
| `VITE_WORKER_URL` | The worker's address, so the browser can wake it on a host that sleeps |

## Control what it costs

You pay for the replies, so check these before you share the link:

- `GUEST_MESSAGE_ALLOWANCE` on the server: messages a Guest gets before they must sign up. The default is 10.
- `SPEND_ALLOWANCE_USD` on the server: what one verified user may spend on your key per month, in dollars. The default is 1.
- `RUN_TOKEN_BUDGET` on the worker: the tokens one Run may use. The default is 60,000.

With [Own keys](./own-key-rotation.md) switched on, users can carry on with a provider key of their own.

## The client's IP address

Rate limits count requests by the `CF-Connecting-IP` header. They hold only if every request passes a proxy that sets that header itself.
Render's edge does. Elsewhere, put the server behind Cloudflare, or behind a proxy that overwrites the header with the real address, and
make sure nobody can reach the server around it.

To check, send a forged header:

```bash
curl -si -H 'CF-Connecting-IP: 203.0.113.1' https://api.example.com/health
```

On Render the edge refuses this with a `403` and `error code: 1000`. A proxy that overwrites the header lets the request through, so check
its configuration instead. If nothing refuses or overwrites the header, anyone can dodge the limits.

## Profile images

Uploads are off until all three variables are set on the server. Setting only some of them stops it from starting.

| Variable               | Value                                                    |
| ---------------------- | -------------------------------------------------------- |
| `SUPABASE_URL`         | `https://your-project-ref.supabase.co`                   |
| `SUPABASE_SECRET_KEY`  | A secret key (`sb_secret_…`) from the project's API keys |
| `PROFILE_IMAGE_BUCKET` | The bucket's name, for example `profile-images`          |

Create the bucket in Supabase's SQL editor. It is public, takes only WebP up to 1 MB, and needs no access policies because only the server
writes to it:

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-images', 'profile-images', true, 1048576, array['image/webp']);
```

## Make yourself an Admin

Set `OPERATOR_TOKEN` on the server to a random value of 32 characters or more, sign up in the app and verify your email. Then, from a local
clone:

```bash
pnpm nebula profile add prod --url https://api.example.com
```

```bash
NEBULA_OPERATOR_TOKEN=your-token pnpm nebula admins grant you@example.com
```

Turn on two-factor authentication in Settings → Security to open the admin dashboard.

## Watch it run

Both services write JSON logs to stdout. To send logs and traces to Grafana Cloud or another OTLP backend, see
[Logging and tracing](./logging.md).

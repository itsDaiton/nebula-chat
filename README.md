<div align="center">

<img src="./apps/client/public/icon.svg" width="144" alt="Nebula Chat icon: a spiral galaxy with four arms around a star" />

# Nebula Chat

**The open-source AI platform for Agents.**

Give it a task, and a team of Agents plans, researches and critiques before it answers. Watch every step,
or talk to one model directly when that's all you need.

[![CI](https://github.com/itsDaiton/nebula-chat/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/itsDaiton/nebula-chat/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-4fd6c0)](./LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-ff8fb0)](./CONTRIBUTING.md)

**[Try it](https://www.nebula-chat.cz)** · [Run it locally](#get-started) · [Host your own](./docs/self-hosting.md) · [Contribute](./CONTRIBUTING.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./media/run-dark.png" />
  <img src="./media/run-light.png" alt="A finished Run: the answer in the chat, with each Agent's Steps in the panel beside it" />
</picture>

</div>

## Why you'll like it

- **Agents that work as a team.** In a **Run**, an Orchestrator plans the task and delegates to a Researcher with web search, an Analyst and a Critic.
- **One model when that's enough.** Quick questions get a Direct reply from the model you pick.
- **Nothing hidden.** Each Agent's Step is recorded with its input, output, time and tokens.
- **Spend stays bounded.** A Run has a token budget and ends with a partial answer instead of overshooting.
- **Replies survive a dropped connection.** Reload mid-answer and it carries on. Stop cancels it.
- **Your choice of model.** OpenAI and Anthropic, with adjustable reasoning effort. Users can bring their own key.
- **No sign-up wall.** Guests chat straight away, and keep their conversations when they register.
- **Built to be operated.** Accounts with 2FA, an admin dashboard, an operator CLI, logs and traces.

## Get started

You need [Node.js 26](https://nodejs.org), [pnpm 12](https://pnpm.io/installation), Docker or Podman, and an
[OpenAI API key](https://platform.openai.com/api-keys).

```bash
git clone https://github.com/itsDaiton/nebula-chat.git
cd nebula-chat
pnpm install
pnpm setup:env
```

`setup:env` writes the `.env` files and generates the local secrets. Set `OPENAI_API_KEY` in `apps/worker/.env`, then:

```bash
docker compose up -d --wait
pnpm db:migrate
pnpm dev
```

Open **<http://localhost:5173>** and send a message. You start as a Guest; Runs need an account, and
[local sign-up works without an email provider](./docs/getting-started.md#without-an-email-provider).

Stuck? See [Getting started](./docs/getting-started.md#troubleshooting).

## How a Run works

```mermaid
flowchart LR
  msg([Your message]) --> intake["Intake<br/>reads the request"]
  intake --> brief[Brief]
  brief --> orch{{"Orchestrator<br/>delegates turn by turn"}}
  orch <--> agents["Researcher · Analyst · Critic"]
  orch -.->|one question at most| you([You])
  orch --> out["Output<br/>writes the answer"]
  out --> reply([Streamed reply])
```

The browser talks only to the **server** (Fastify, PostgreSQL), which puts each reply on a Redis queue. The **worker** makes every
model call and streams the result back, so slow model work never blocks the API. The client is React with Tailwind and shadcn/ui. It is
TypeScript end to end, in one pnpm and Turborepo monorepo.

## Learn more

| | |
| --- | --- |
| [Getting started](./docs/getting-started.md) | Local setup, optional services, troubleshooting |
| [Self-hosting](./docs/self-hosting.md) | Deploy your own, and what to configure |
| [Architecture](./docs/architecture.md) | How the parts fit together, with diagrams |
| [Authentication](./docs/auth.md) | Guests, accounts, sign-in and allowances |
| [Models](./docs/model-catalog.md) and [Agents](./docs/agent-catalog.md) | What ships in the catalogs, and [how to change them](./docs/catalogs.md) |
| [Logging and tracing](./docs/logging.md) | What is logged, and how to read it in Grafana |
| [Glossary](./GLOSSARY.md) | The words the product and the code share |
| [Decisions](./docs/adr) | Why it is built this way |

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](./CONTRIBUTING.md) gets you from clone to a green PR.
Please report security problems [privately](./SECURITY.md).

## License

[MIT](./LICENSE)

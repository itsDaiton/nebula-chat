# Nebula Chat Client

The frontend is a React 19 + Vite SPA for Nebula Chat.

It provides:
- Chat UI with streaming assistant responses
- Session list/search navigation
- Run inspector for every step of an assistant reply
- Admin console for users, sessions, runs, usage and operations
- Responsive layout built with Tailwind and shadcn/ui

## Prerequisites

- Node.js `26.12.1` (repo `.nvmrc`)
- pnpm `>=12` (pinned to `12.10.0` via `packageManager`)

## Local setup

1. Install dependencies from the monorepo root:

   ```bash
   pnpm install
   ```

2. Create frontend env file:

   ```bash
   cp apps/client/.env.example apps/client/.env
   ```

3. Set `VITE_API_URL` in `apps/client/.env`:

   ```env
   VITE_API_URL=http://localhost:3000
   ```

4. Start the app:

   ```bash
   pnpm --filter @nebula-chat/client run dev
   ```

The frontend runs at `http://localhost:5173`.

## Scripts

Run from the repo root:

```bash
pnpm --filter @nebula-chat/client run dev
pnpm --filter @nebula-chat/client run build
pnpm --filter @nebula-chat/client run preview
pnpm --filter @nebula-chat/client run typecheck
pnpm --filter @nebula-chat/client run generate:api  # Regenerate the Orval client from openapi/openapi.yaml
```

## Container notes

If you want to containerize this package manually, you can still build/run it with Podman or
Docker. For local development, the pnpm flow above is the recommended path.

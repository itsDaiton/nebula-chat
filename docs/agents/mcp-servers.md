# MCP servers

[`.mcp.json`](../../.mcp.json) is loaded without asking in cloud and non-interactive sessions, so nothing in it may hold a secret or reach
production. Versions are pinned: bump one deliberately, to a release at least two weeks old.

- **Playwright** drives local dev servers only. Install its browser once with `npx @playwright/mcp@latest install-browser chromium`, or set
  `PLAYWRIGHT_MCP_EXECUTABLE_PATH` to a preinstalled one. It refuses `file:` URLs.
- **TanStack Charts** ships its docs in the package (`node_modules/@tanstack/charts/docs`); for Base UI read
  [base-ui.com/llms.txt](https://base-ui.com/llms.txt).
- **Personal servers** (GitHub, Supabase, Render, Grafana Cloud, Resend) can change production. Add them at user scope, read-only where
  they offer it, and allow them in `~/.claude/settings.json`: `allowedMcpServers` in the project's settings blocks the rest. Supabase
  takes `project_ref=<ref>&read_only=true`; Render has no read-only mode; Resend sends real email.

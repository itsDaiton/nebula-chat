---
paths:
  - 'apps/server/src/**/*.routes.ts'
  - 'apps/server/src/plugins/authGate.plugin.ts'
  - 'apps/server/src/plugins/authGate/**'
---

# Access levels

Every route declares exactly one level in `config: { access: '…' }` ([ADR-0036](../../docs/adr/0036-every-route-declares-its-access-level.md)). The `authGate` plugin's `onRoute` hook attaches the gate as an `onRequest` hook and throws at boot, which also fails `generate:openapi`, on a route with none or an unknown one.

| Level        | Who                                                                          | Gate                    |
| ------------ | ---------------------------------------------------------------------------- | ----------------------- |
| `public`     | anyone                                                                       | none                    |
| `user`       | a Guest or a Registered user                                                 | `requireAuthentication` |
| `registered` | a Registered user                                                            | `requireRegistered`     |
| `verified`   | a Registered user with a verified email                                      | `requireVerified`       |
| `admin`      | an acting Admin: role, verified, not banned, second factor this auth session | `requireAdmin`          |
| `operator`   | the holder of the operator token                                             | `requireOperator`       |

- **Deny by default.** Never attach a gate by hand: no `preHandler: requireX`, no `onRequest: requireX`. A condition on top of a level (a verified email) is a level, not a hook on the route.
- **`freshSession: true`** beside `access` makes a session gate read past better-auth's cookie cache, which outlives a revoked auth session by up to five minutes. Set it where one request opens something long-lived (the Live channel); `admin` always does it.
- **`plugins/authGate/` is split by job.** `sessionData` is what a handler or hook imports to read the session (`getSessionData`), `gates` and `operatorGate` hold the gates, `accessLevel` the level table, `accessHook` the `onRoute` hook and `authRoutes` the better-auth mount. A handler never imports the plugin.
- **`onRequest` only.** A gate runs before the body is parsed, so an anonymous caller gets 401, not a 400 describing the schema. A hook that needs the body (`messageAllowanceHook`) stays `preHandler` and runs after the gate; a hook that needs the session but not the body goes in `onRequest`, which the gate precedes.
- **`public` is an allowlist,** each entry with a one-line reason: `/` and `/health` (probes), `/api/auth/*` (better-auth checks itself), `/docs` and `/openapi.json` (the docs), and CORS preflights.
- **Privileged routes hide.** `admin` answers a signed-in non-Admin (Guest, Registered, banned, unverified) and `operator` answers a missing, wrong or unset token with `reply.callNotFound()`, byte-identical to an unknown route. Only an admin-role user short of a second factor gets `403 TwoFactorRequired`, so the dashboard can send them to enrol.
- **Ownership is not a level.** Another User's Session, Message, Run or stream answers 404, never 403 (so ids don't leak), enforced in the repository query. "Owner or Admin" stays `user`, with an explicit audited Admin branch in the service (`isActingAdmin`).
- **The spec follows the level.** Each operation's `security`, its 401/403/500 (or the operator's 404/500)
  responses, the sentence closing its description ("Requires an Admin…") and its "Access: …" line all come from
  the level (`plugins/authGate/accessLevel.ts`); never write them by hand. A route declares only its own responses (400,
  404, 429, a route-specific 403), and an entry it does declare for a status wins over the level's.
- **Rate limits.** `/api/internal/*` and `/api/admin/*` each share one bucket per IP, set in `plugins/privilegedRoutes.plugin.ts` as an instance `onRequest` hook. It runs ahead of the gate's route hook, so a wrong operator token still counts. Session creation and sending set `config.rateLimit` on the route, which runs after the gate.
- **Rate-limit numbers** live in [rate-limits.md](../../docs/rate-limits.md), which a limit change updates. All key on `CF-Connecting-IP`.

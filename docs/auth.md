# Authentication

Nebula Chat delegates authentication to [better-auth](https://better-auth.com),
configured once in the first-party library [`@nebula-chat/auth`](../libs/auth) and
mounted by the server. This document describes how the running system behaves. For
the rationale behind the design, see
[ADR-0010](./adr/0010-better-auth-for-auth.md); for the domain terms (**User**,
**Guest**, **Registered user**, **Message allowance**, **Claim**) see
[GLOSSARY.md](../GLOSSARY.md).

## Model

There is no sign-up wall. Access has three states:

| State           | How it is reached                                                 | Capability                                                            |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------- |
| Unauthenticated | No session cookie                                                 | Nothing — every API route returns `401`                               |
| Guest           | Client calls `POST /api/auth/sign-in/anonymous`                   | Full read/write, but streaming is capped at `GUEST_MESSAGE_ALLOWANCE` |
| Registered      | Guest or visitor signs up / signs in with email, Google or GitHub | Uncapped; inherits the Guest's sessions via the claim                 |

A visitor becomes a Guest **only when the client explicitly requests an anonymous
session** — the server never mints one implicitly. On the first sign-up or sign-in,
the Guest's sessions are reassigned to the new account (see [Account linking](#account-linking)).

```mermaid
stateDiagram-v2
  [*] --> Unauthenticated
  Unauthenticated --> Guest: the session guard calls sign-in/anonymous
  Guest --> Registered: sign up or sign in, email or social (Claim)
  state Registered {
    [*] --> Unverified: email sign-up
    [*] --> Verified: provider-verified email
    Unverified --> Verified: verification link or password reset
  }
  Registered --> Guest: sign out, sign out everywhere, account deletion
  note right of Guest
    Guest and Unverified are Metered users:
    both are held to the Message allowance.
  end note
```

The browser always holds some identity: signing out, or deleting the account, drops the
client back to a fresh Guest, never to Unauthenticated.

### Becoming a Guest

```mermaid
sequenceDiagram
  participant C as Client<br/>session guard · ensureSession
  participant A as Server<br/>/api/auth/* (better-auth)
  participant PG as Postgres
  participant R as Redis

  C->>A: GET /api/auth/get-session
  A-->>C: null (no cookie)
  C->>A: POST /api/auth/sign-in/anonymous
  A->>PG: insert users (is_anonymous = true)
  A->>R: auth:* sign-in session
  A-->>C: Set-Cookie session_token + session_data
  Note over C: the app renders only now
```

## Components

| Piece                 | Location                                                                                          | Responsibility                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@nebula-chat/auth`   | [`libs/auth`](../libs/auth)                                                                       | Builds the configured better-auth instance. Takes all dependencies as injected config; never reads `process.env`.                                 |
| Server auth singleton | [`src/auth.ts`](../apps/server/src/auth.ts)                                                       | Constructs the one instance, injecting the resolved env, the `@nebula-chat/db` client, `redis.authStore`, the Pino logger, and the Resend sender. |
| `authGate` plugin     | [`src/plugins/authGate.plugin.ts`](../apps/server/src/plugins/authGate.plugin.ts) and `authGate/` | Mounts the `/api/auth/*` handler and exposes the route gates.                                                                                     |

`createAuth()` receives its dependencies rather than importing them, matching the
convention `@nebula-chat/otel` and `@nebula-chat/redis` follow:

```ts
export const auth = createAuth({
  db, // @nebula-chat/db client (Drizzle adapter)
  authStore, // @nebula-chat/redis SecondaryStorage
  logger, // @nebula-chat/otel Pino logger — better-auth's log sink
  secret, // BETTER_AUTH_SECRET
  baseURL, // BETTER_AUTH_URL
  trustedOrigins, // origins allowed to call the auth endpoints
  sendEmail, // createResendEmailSender({ apiKey: RESEND_API_KEY, from: EMAIL_FROM })
  errorURL, // `${CLIENT_URL}/auth` — where a failed social sign-in lands
  socialProviders, // socialProvidersFromEnv(env) — Google / GitHub OAuth apps that are configured
  onUserDeleted, // deleteProfileImageOfDeletedUser(profileImageStore, logger) — deletes the uploaded file on Account deletion
});
```

Consumers import the singleton (`import { auth } from '@server/auth'`) rather than
constructing their own, mirroring `src/db.ts` and `src/redis.ts`.

## Configuration

The instance is configured with:

| Setting                  | Value                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database adapter         | Drizzle over `@nebula-chat/db` (`provider: 'pg'`). `advanced.database.generateId: 'uuid'` so Postgres generates ids, keeping `sessions.userId` a plain uuid FK.                                                                                                                                                                                                                                          |
| Email / password         | Enabled. Password hashing is better-auth's built-in default (scrypt). Password reset enabled; a reset revokes the user's other auth sessions.                                                                                                                                                                                                                                                            |
| Email verification       | Sent on sign-up (`sendOnSignUp`), **not required** to sign in; following the link verifies and signs the user in. See [Email](#email).                                                                                                                                                                                                                                                                   |
| Social providers         | Google and GitHub, each enabled only when the server is given its OAuth client id + secret. See [Social sign-in](#social-sign-in).                                                                                                                                                                                                                                                                       |
| Anonymous plugin         | `POST /sign-in/anonymous` mints a Guest. Its `onLinkAccount` hook runs the claim.                                                                                                                                                                                                                                                                                                                        |
| Have I Been Pwned plugin | Rejects sign-up with a known-breached password (`400 PASSWORD_COMPROMISED`); a reset is checked by the reset guard instead.                                                                                                                                                                                                                                                                              |
| openAPI plugin           | Serves the auth API reference — see [API reference](#interactive-reference).                                                                                                                                                                                                                                                                                                                             |
| Admin plugin             | Adds `role` and ban fields; impersonation is off (no role holds the permission). Its `/api/auth/admin/*` endpoints are answered `404 NotFound` by the `authGate` plugin, dot-segment spellings included, and a before hook refuses any HTTP request that still reaches them; only the server's `auth.api.*` calls get through ([ADR-0027](./adr/0027-admin-role-two-factor-full-read-and-audit-log.md)). |
| Two-factor plugin        | TOTP and backup codes (issuer "Nebula Chat"); a trusted device lasts 30 days, except for an Admin and a User in Pending deletion. Enabling asks for the password, so a social-only user cannot enrol until they set one.                                                                                                                                                                                 |
| `secondaryStorage`       | The `@nebula-chat/redis` `authStore` — auth sessions, verification records, and rate-limit counters.                                                                                                                                                                                                                                                                                                     |
| `session.cookieCache`    | Enabled — a short-lived signed cookie lets most requests validate without a store round-trip.                                                                                                                                                                                                                                                                                                            |
| `rateLimit`              | Enabled, `storage: 'secondary-storage'` (Redis). Keyed per client by `advanced.ipAddress.ipAddressHeaders: ['cf-connecting-ip']` — see below.                                                                                                                                                                                                                                                            |

Rate limits are per client IP, read only from `CF-Connecting-IP`: Render fronts the API with
Cloudflare, which sets that header itself, whereas `X-Forwarded-For` keeps whatever the client
sent and would let anyone pick their own bucket. Without a resolvable IP better-auth falls back to
one shared bucket per path (the `auth.library.log` WARN), so one burst of sign-ins would lock out
everyone. Outside Render the header is absent, so run behind a proxy that sets it.

Custom rules (`AUTH_RATE_LIMIT_RULES` in `libs/auth/src/auth.ts`) tighten the routes an attacker would hammer:
Guest creation, second-factor verification and the CLI device code. Every limit is in [rate-limits.md](./rate-limits.md).

Redis is a hard dependency for authentication. Unlike the chat cache (fail-open,
ADR-0009), the `authStore` lets Redis errors propagate: durable identity survives in
Postgres, but live sessions depend on Redis, buffered only by the cookie-cache window.

## Endpoints

The server registers a single catch-all route,
`GET|POST /api/auth/*`, which hands the raw Node request/response to better-auth's
`toNodeHandler(auth)`. better-auth reads the raw request body itself, so the JSON
body parser is disabled **for this route only** via an encapsulated child scope; the
rest of the API keeps normal JSON parsing. The route is `{ schema: { hide: true } }`
and does not appear in the OpenAPI spec. The reply is hijacked, so a throw from the
handler (a Redis error from the `authStore`, say) never reaches `errorHandler`: the route
logs it as `http.request.failed` and answers `500` `Internal` itself, or drops the
connection if the headers were already sent.

All authentication happens by calling better-auth's endpoints under `/api/auth`.
This instance exposes the following, given its configuration (email/password with
verification and reset + social + anonymous). The examples use a cookie jar (`jar.txt`) because auth is cookie-based —
`-c` writes the session cookies, `-b` sends them on the next call — and assume the
server is at `http://localhost:3000` (`BETTER_AUTH_URL`).

### `POST /api/auth/sign-in/anonymous` — become a Guest

Creates a Guest user and session. Errors if the caller is already anonymous.

```bash
curl -i -c jar.txt -X POST http://localhost:3000/api/auth/sign-in/anonymous
```

### `POST /api/auth/sign-up/email` — register

Registers with email + password. If a Guest session is present, the claim moves that
Guest's sessions to the new account. A breached password is rejected with
`400 PASSWORD_COMPROMISED`.

```bash
curl -i -b jar.txt -c jar.txt -X POST http://localhost:3000/api/auth/sign-up/email \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"a-long-unique-passphrase","name":"You"}'
```

### `POST /api/auth/sign-in/email` — sign in

Signs in with email + password. If a Guest session is present, the claim runs as above.

```bash
curl -i -c jar.txt -X POST http://localhost:3000/api/auth/sign-in/email \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"a-long-unique-passphrase"}'
```

### `POST /api/auth/sign-in/social` — sign in with Google or GitHub

Starts the OAuth flow and answers `{ url, redirect: true }`; the client sends the browser to
`url`, the provider's consent screen. `callbackURL` and `errorCallbackURL` must be trusted
origins (`CLIENT_URL`). A provider the server has no credentials for answers
`404 PROVIDER_NOT_FOUND`. See [Social sign-in](#social-sign-in) for the rest of the round trip.

```bash
curl -i -b jar.txt -c jar.txt -X POST http://localhost:3000/api/auth/sign-in/social \
  -H 'content-type: application/json' \
  -d '{"provider":"github","callbackURL":"http://localhost:5173/","errorCallbackURL":"http://localhost:5173/auth"}'
```

### `GET /api/auth/callback/:provider` — the provider's redirect back

Where Google or GitHub returns the browser. Exchanges the code, signs the user in (creating
the account on first use), runs the claim if a Guest started the flow, and redirects to
`callbackURL`; on failure it redirects to `errorCallbackURL?error=<code>`.

### `GET /api/auth/get-session` — current session

Returns `{ session, user }`, or `null` when there is no session. This is how the
client learns its auth state.

```bash
curl -s -b jar.txt http://localhost:3000/api/auth/get-session
```

### `POST /api/auth/sign-out` — sign out

Invalidates the current session and clears the session cookies.

```bash
curl -i -b jar.txt -X POST http://localhost:3000/api/auth/sign-out
```

### `POST /api/auth/send-verification-email` — resend the verification email

Emails a fresh verification link. With a session, `email` must be the session user's,
and an already-verified email is rejected (`400 EMAIL_ALREADY_VERIFIED`). `callbackURL`
is where the link lands afterwards — the client passes its `/auth/verify-email` page.

```bash
curl -i -b jar.txt -X POST http://localhost:3000/api/auth/send-verification-email \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","callbackURL":"http://localhost:5173/auth/verify-email"}'
```

### `GET /api/auth/verify-email` — follow the verification link

The emailed link. Verifies the email, refreshes the session cookie (or creates a session),
and redirects to `callbackURL`; on a bad token it redirects there with
`?error=TOKEN_EXPIRED` or `?error=INVALID_TOKEN`.

### `POST /api/auth/request-password-reset` — forgot password

Emails a reset link when an account exists, and answers the same `200` either way.
`redirectTo` is the client's `/auth/reset-password` page.

```bash
curl -i -X POST http://localhost:3000/api/auth/request-password-reset \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","redirectTo":"http://localhost:5173/auth/reset-password"}'
```

The emailed link (`GET /api/auth/reset-password/:token`) redirects to `redirectTo?token=…`,
or `redirectTo?error=INVALID_TOKEN` when the token is unknown or expired.

### `POST /api/auth/reset-password` — set the new password

Consumes the token and sets the password, then revokes the user's sessions and marks the
email verified (the emailed link proves ownership). A reset token works **once**, for **one
hour**; an unknown, expired, already-used or edited token is rejected with
`400 INVALID_TOKEN`. Requesting another link does not cancel earlier ones, which stay
usable until they expire.

A `before` hook in `@nebula-chat/auth` vets the new password while the token is still
unspent, because better-auth consumes the token before it hashes the password. It answers
`400 PASSWORD_COMPROMISED` (Have I Been Pwned) or `400 PASSWORD_REUSED` (the current
password), and the same link can be retried with a different password. The guard is
[`libs/auth/src/passwords/passwordRejection.ts`](../libs/auth/src/passwords/passwordRejection.ts).

```bash
curl -i -X POST http://localhost:3000/api/auth/reset-password \
  -H 'content-type: application/json' \
  -d '{"token":"<token from the link>","newPassword":"another-long-passphrase"}'
```

### `POST /api/auth/change-password` — Password change (signed in)

A Registered user replaces their password by proving the current one. Body
`{ currentPassword, newPassword, revokeOtherSessions? }`; the client always sends
`revokeOtherSessions: true`, so every other auth session is deleted and the current device
gets a fresh session cookie (devices holding a still-valid cookie cache stay signed in until
it expires). better-auth answers `400 INVALID_PASSWORD` for a wrong current password,
`PASSWORD_TOO_SHORT` / `PASSWORD_TOO_LONG`, and `PASSWORD_COMPROMISED` (Have I Been Pwned).
The `before` hook in `@nebula-chat/auth` adds `400 PASSWORD_REUSED` when the new password
equals the current one (`findChangePasswordRejection` in
[`libs/auth/src/passwords/passwordRejection.ts`](../libs/auth/src/passwords/passwordRejection.ts)). No email is sent.

```bash
curl -i -X POST http://localhost:3000/api/auth/change-password \
  -H 'content-type: application/json' -b cookies.txt \
  -d '{"currentPassword":"old-passphrase","newPassword":"another-long-passphrase","revokeOtherSessions":true}'
```

### `POST /api/auth/revoke-sessions` — sign out everywhere

Deletes every auth session of the signed-in user, the current one included, but leaves this
device's cookie in place, so Settings follows it with `sign-out`. Devices holding a still-valid
cookie cache stay signed in until it expires (up to 5 minutes).

### `POST /api/auth/delete-user` — Account deletion

Enabled by `user.deleteUser.enabled` in `@nebula-chat/auth`. Body `{ password? }`: a user with
a credential password must send it — the `before` hook answers `400 PASSWORD_REQUIRED` when they
don't (better-auth alone would accept a sign-in under a day old), and better-auth `400
INVALID_PASSWORD` when it's wrong. A user without one (Google/GitHub only) sends nothing and
needs an auth session younger than a day (`400 SESSION_EXPIRED` otherwise). The guard is
[`libs/auth/src/accountDeletion/deleteAccountRejection.ts`](../libs/auth/src/accountDeletion/deleteAccountRejection.ts). The `before` hook then ends the request itself
(ADR-0028): it repeats better-auth's password or freshness check, sets `users.pending_deletion_at`, revokes every auth
session, clears the cookie and answers `{ success: true, message: "User deleted" }`, the shape the client always got.
Nothing is deleted: the User, their Sessions and Messages stay for the 30 days before the Purge. A `token` in the body is
refused, since better-auth would honour one with a hard delete.

`user.deleteUser`'s `beforeDelete`/`afterDelete` hooks ([`userDeletion.ts`](../libs/auth/src/accountDeletion/userDeletion.ts)) and the
server's `onUserDeleted` callback (the Profile image file) are not reached by this endpoint any more; they stay for the Purge.

### Pending deletion: sign-in, restore and sign-up

- **Sign-in.** A `databaseHooks.session.create.before` hook sees every sign-in method (password, social, two-factor,
  email verification). For a pending User it issues no session and stores a one-time restore token in the `verification`
  table (`restore-account:<token>`, 10 minutes). Password sign-in answers `403 ACCOUNT_PENDING_DELETION` with `purgeDate`
  and `restoreToken` in the body; a social sign-in redirects to `<errorURL>?pending=<purgeDate>&restoreToken=<token>`.
  Sign-in checks the password first, so the outcome never confirms an account to a stranger.
  A User with two-factor enabled gets the token only after a verified code (`/two-factor/*`) or a social sign-in, which
  never asks for one. Their password sign-in gets the usual `twoFactorRedirect` challenge: the hook lets that session
  through for the two-factor plugin to delete, and the `pending-deletion-sign-in` plugin drops a trusted-device cookie so
  the code is still asked, then refuses (no token) any session that survives anyway.
  An email-verification link redirects like a social sign-in.
- **Restore.** `POST /api/auth/restore-account` with `{ token }` (the `restore-account` plugin in `@nebula-chat/auth`)
  consumes the token, clears `pending_deletion_at` and signs the User in. Declining needs no call: the token expires and the
  User stays pending. A bad or used token is `400 INVALID_RESTORE_TOKEN`.
- **Sign-up.** `POST /api/auth/sign-up/email` with a pending email answers `409 EMAIL_PENDING_DELETION`, pointing to sign-in.
- **Guest claim.** No session is issued for a pending User, so the anonymous plugin never links a Guest's Sessions to one.
- **Admin.** `POST /api/admin/users/:id/restore` clears the mark, audited as `user.restored`; a User who is not pending is `409`.

### `POST /api/auth/delete-anonymous-user` — delete the Guest

Deletes the current anonymous user (anonymous plugin). Only reachable while signed in
anonymously.

```bash
curl -i -b jar.txt -X POST http://localhost:3000/api/auth/delete-anonymous-user
```

### Interactive reference

The Fastify catch-all is `hide: true`, so these endpoints are absent from the
application's own `openapi.yaml`. better-auth's `openAPI` plugin serves an interactive
[Scalar](https://scalar.com/) reference at `/api/auth/reference`, backed by the
OpenAPI 3.1 schema at `/api/auth/open-api/generate-schema` (the reference UI fetches
that schema). The reference lists better-auth's full core catalogue — including
endpoints for features this instance does not enable, such as email change — so
the hand-written list above is the authoritative set of active endpoints.

## Sessions and cookies

Authentication is **cookie-based**; the application issues no JWTs, and the only bearer
token is the `nebula` CLI's auth session token ([CLI login](#cli-login-device-authorization)).
On a successful sign-in better-auth sets:

| Cookie                      | Contents                                                                                                                     | Attributes                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `better-auth.session_token` | An opaque, secret-signed session identifier. The session record itself lives in Redis.                                       | `httpOnly`, `SameSite=Lax`, `secure` in production |
| `better-auth.session_data`  | A signed cache of the session + user (base64url + HMAC with `BETTER_AUTH_SECRET`), present because `cookieCache` is enabled. | `httpOnly`, `SameSite=Lax`, `secure` in production |

Over HTTPS better-auth adds the `__Secure-` prefix, so production names are
`__Secure-better-auth.session_token` and `__Secure-better-auth.session_data`.

The session identifier is opaque and carries no claims: the source of truth is the
session record in Redis, keyed by that identifier. The `session_data` cookie is a
performance cache — most requests validate from it without touching Redis, and it is
re-derived from the record when it expires. There is no JWT because the app has no
need for a stateless, self-describing token verifiable by a third party; a
server-validated session keyed to a signed cookie is sufficient and lets a session be
revoked immediately by deleting its record.

Because both cookies are `httpOnly`, client-side JavaScript cannot read them. They
are visible in the browser under **DevTools → Application → Cookies**, and the client
learns its auth state by calling `GET /api/auth/get-session`, not by inspecting the
cookie.

### The client and the API must share a site

Browsers neither store nor send a `SameSite=Lax` cookie on a request between two
different _sites_ (registrable domains). The client and the API therefore have to be
the same site in every environment, or sign-in silently fails: the anonymous sign-in
answers `200`, the browser drops its cookie, and every later request is a `401`.

| Environment | Client                       | API                          |
| ----------- | ---------------------------- | ---------------------------- |
| Local       | `http://localhost:5173`      | `http://localhost:3000`      |
| Production  | `https://www.nebula-chat.cz` | `https://api.nebula-chat.cz` |

Two `onrender.com` subdomains do **not** qualify: `onrender.com` is on the Public
Suffix List, so `x.onrender.com` and `y.onrender.com` are different sites. Production
needs the API on a subdomain of the client's own domain. Loosening the cookies to
`SameSite=None` is not a substitute — Safari and Brave block cross-site cookies outright.

## Storage

| Data                                                   | Store               | Rationale                                            |
| ------------------------------------------------------ | ------------------- | ---------------------------------------------------- |
| `users`, `account` (durable identity, password hashes) | Postgres            | A Redis outage must cost live sessions, not accounts |
| `session`, `verification`, rate-limit counters         | Redis (`authStore`) | Disposable, high-churn — kept off Postgres           |

Sessions are not persisted to Postgres (`storeSessionInDatabase` is unset); setting
that flag would move them there. The password hash lives on the `account` row
(`credential` provider), not on `users`.

## Route protection

Every route declares one Access level in `config.access` ([ADR-0036](./adr/0036-every-route-declares-its-access-level.md)):
`public`, `user`, `registered`, `verified`, `admin` or `operator`. The `authGate` plugin's `onRoute` hook attaches the matching gate
as an `onRequest` hook, so a caller who is not allowed is turned away before the body is parsed, and refuses to boot
when a route declares none. The session gates resolve the session with
`auth.api.getSession({ headers: fromNodeHeaders(req.headers) })` and, on success,
attach it to the request:

| Gate (level)                       | Behavior                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requireAuthentication` (`user`)   | Requires any session (Guest or Registered). `401 Unauthorized` when there is none.                                                                                                                                                                                                                                                    |
| `requireRegistered` (`registered`) | `requireAuthentication` plus `403 Forbidden` when the user is a Guest (`user.isAnonymous`).                                                                                                                                                                                                                                           |
| `requireAdmin` (`admin`)           | Guards `/api/admin/*`. Reads past the cookie cache. `404` (Fastify's own not-found, so the route does not confirm it exists) unless a verified, unbanned user with `role: admin`; then `403 TwoFactorRequired` unless they enrolled in 2FA and this auth session passed it ([below](#two-factor-auth-sessions)). No session is `401`. |
| `requireOperator` (`operator`)     | Guards `/api/internal/*`. Admits only `Authorization: Bearer <OPERATOR_TOKEN>`; a missing, malformed or wrong token, or an unset `OPERATOR_TOKEN`, is the same `404`.                                                                                                                                                                 |

### Two-factor auth sessions

better-auth 1.7's two-factor plugin leaves no mark on the auth session it creates after a code is
verified, and a trusted-device or social sign-in skips the challenge with nothing to tell it apart.
So `@nebula-chat/auth` adds its own session field, `twoFactorVerified` (default `false`, never
client-settable), and an after hook sets it on the auth session that a successful
`/two-factor/verify-totp` or `/verify-backup-code` answers with (no emailed or texted codes). That is the session
the challenge just created, or the caller's own when they verify a code while already signed in. The
second case is how an Admin on a trusted device, or signed in through Google or GitHub, steps up
to the admin API ([ADR-0027](./adr/0027-admin-role-two-factor-full-read-and-audit-log.md) §2).

Signing out and in again does not help an Admin who uses Google or GitHub: that sign-in skips the challenge every time.
Settings → Security offers such an Admin **Verify a code** while two-factor is on and the session is unverified. The
client verifies the code, then re-reads the session past the cookie cache so the warning clears and the admin gate opens.
An Admin cannot trust a device, so no sign-in or step-up offers it ([ADR-0027](./adr/0027-admin-role-two-factor-full-read-and-audit-log.md) §2).

### CLI login (device authorization)

`nebula login` signs an Admin in from a terminal with the OAuth 2.0 Device Authorization Grant (RFC 8628),
through better-auth's device authorization plugin
([ADR-0029](./adr/0029-operator-cli-as-an-api-client.md)). The plugin serves only the client id `nebula-cli`;
a code lasts 10 minutes and is polled every 5 seconds.

```mermaid
sequenceDiagram
  participant C as nebula CLI
  participant S as Server (/api/auth)
  participant B as Admin's browser (/device)
  C->>S: POST /device/code (client_id nebula-cli)
  S-->>C: device_code, user_code, verification URL
  C->>B: opens CLIENT_URL/device?user_code=…
  loop every interval, +5s on slow_down
    C->>S: POST /device/token
    S-->>C: authorization_pending
  end
  B->>S: GET /device?user_code=… (claims the code)
  B->>S: POST /device/approve
  C->>S: POST /device/token
  S-->>C: access_token (the auth session token)
  C->>S: GET /get-session (Authorization: Bearer)
```

- **Only an acting Admin reviews a code.** `cliLoginPlugin` (`libs/auth/src/cliLogin.ts`) holds
  `GET /device`, `/device/approve` and `/device/deny` to the admin gate's own rule (`findAdminRefusal`, which `/api/admin/*` calls too), read past the cookie
  cache: anyone else gets `403` `ADMIN_REQUIRED` or `TWO_FACTOR_REQUIRED`, and no auth session gets `401`
  `AUTHENTICATION_REQUIRED` (the plugin's own read trusts the cookie cache, which outlives a revoked session). Reading a code claims it for
  that Admin, which is why the read is guarded too.
- **The CLI's auth session is an ordinary one**, marked `twoFactorVerified` when the code is traded for
  it: it inherits the second factor of the session that approved it, so the admin gate applies unchanged
  and a revoked role or a ban still stops it at once.
- **Bearer tokens are read on two routes only.** The CLI has no cookie jar, so `cliBearerPlugin` accepts
  `Authorization: Bearer <auth session token>` on `/get-session` (what `whoami` and every server gate call)
  and `/sign-out` (`logout`). Everywhere else auth stays cookie-only: better-auth runs every before hook
  against the original request, so a hook that reads the auth session would not see one named by a bearer
  token and would let the request through.
- **CLI sessions last 12 hours, whatever the use.** A `session.create.before` hook (`cliSessionLifetime`) sets
  `expiresAt` on the session made by `/device/token`; browser sessions keep better-auth's 7 days. Bearer reads set
  `disableRefresh`, so better-auth's rolling refresh never extends a CLI session. Once it expires, `nebula whoami`
  and the admin commands tell the operator to run `nebula login` again.
- The review response carries `expires_at`, added for the page's countdown.

### Admins and the Operator

The Operator grants the first Admin with `POST /api/internal/admins {email}`, revokes with
`DELETE /api/internal/admins/{email}` and lists with `GET /api/internal/admins`, all behind the
operator token. A grant needs a verified, unbanned Registered user. Each
change writes one Audit log entry with the Operator as actor. The role is written the way
`auth.api.setRole` writes it (`internalAdapter.updateUser`), so the user cached in their auth
sessions changes too; the endpoint itself needs an Admin's session, which the Operator lacks.

An Admin grants or revokes the role with `POST /api/admin/users/{id}/role {role}` and bans or unbans
with `POST /api/admin/users/{id}/ban {reason, expiresAt?}` and `/unban`, through better-auth's server
API (`setRole`, `banUser`, `unbanUser`) with the Admin's own headers. A Guest, an unverified or a
banned user cannot be made Admin (`NotEligibleForAdmin`), and the last active Admin cannot be demoted
or banned (`LastAdmin`). A ban revokes every auth session; cookie-cache holders may stay signed in up
to five minutes. A banned sign-in is refused with the plugin's `BANNED_USER` error, whose message
carries the reason and end time; once `banExpires` passes, the next sign-in lifts the ban.

Handlers read the owner through `getSessionData(req)` (`plugins/authGate/sessionData.ts`) rather than an untyped request
property. A route picks its gate by declaring its level:

```ts
app.post('/', { config: { access: 'user' }, schema: {/* ... */} }, handler);
```

Every Session and message route is `user`: there is no
unauthenticated read path, so a caller with no auth session receives `401` rather than
data. On top of the gate, reads are **owner-scoped** — `getSession`,
`listSessions`, `searchSessions`, `getMessage`, and `listMessages` filter by
the auth session's user, and the message and chat write paths verify the target Session
belongs to the caller. A row owned by another user reads as **`404`** (never `403`),
so the gate never reveals that a row exists. The message allowance caps only
_streaming_; a capped Guest can still read their own sessions and messages.

## Message allowance

The allowance is application logic, not better-auth's rate limiter. It is enforced in
the chat-send `preHandler`
[`chat.messageAllowance.hook.ts`](../apps/server/src/modules/chat/chat.messageAllowance.hook.ts),
which runs after `requireAuthentication` (so the session is attached) and before the
handler, so a capped Guest is rejected before the Message is stored or a reply is queued:

- Verified Registered users are uncapped — the check is skipped. A Registered user whose
  email is still unverified is metered exactly like a Guest until they verify.
- Otherwise the user's live `role='user'` message count plus those Messages' `regenerations`
  (one Postgres query joined to their sessions) is compared against `GUEST_MESSAGE_ALLOWANCE`. At or above the
  cap, the send is rejected.

No Redis counter is involved; at a cap of ~10 the live count is exact and stateless.

```mermaid
flowchart TD
  send(["POST /api/sessions/:sessionId/messages"]) --> auth{requireAuthentication}
  auth -->|no session| e401[401]
  auth --> hook["messageAllowanceHook<br/>getMessageAllowance"]
  hook --> verified{verified<br/>Registered user?}
  verified -->|yes| ok[send goes through]
  verified -->|"no: Guest or unverified"| count["count role = 'user' Messages<br/>and their regenerations<br/>across the User's Sessions"]
  count --> left{"remaining > 0?<br/>GUEST_MESSAGE_ALLOWANCE − used"}
  left -->|yes| ok
  left -->|no| e403["403 MessageAllowanceReached"]
  read(["GET /api/chat/message-allowance"]) --> hook2["getMessageAllowance"] --> body["{metered, limit, used, remaining}"]
```

The metered decision and the count live in one function,
[`getMessageAllowance`](../apps/server/src/modules/chat/chat.messageAllowance.service.ts),
which both the hook and the read endpoint below call, so what the client displays and what
the server enforces cannot drift.

### Reading the allowance

`GET /api/chat/message-allowance` (operation `getMessageAllowance`, so the generated
client exposes `useGetMessageAllowance`) tells the caller how much is left. It answers
`200` for any authenticated user and the standard `401` envelope with no session. The
response is a discriminated union on `metered`:

```json
{ "metered": true, "limit": 10, "used": 3, "remaining": 7 }
```

for a Metered user (a Guest, or a Registered user still unverified), and

```json
{ "metered": false }
```

for a verified Registered user, which never touches the database. `limit` is
`GUEST_MESSAGE_ALLOWANCE`, `used` is the raw live count, and `remaining` is
`max(0, limit - used)`: lowering the configured cap can leave `used` above `limit`, but
`remaining` never goes negative. `remaining: 0` is exactly the state in which a send is
refused with `MessageAllowanceReached`. The route is a plain read: it carries no rate-limit
override and runs none of the send-path hooks, so it never spends the allowance.

### Spend allowance

A verified Registered user is not Metered, so a second hook,
[`chat.spendAllowance.hook.ts`](../apps/server/src/modules/chat/chat.spendAllowance.hook.ts),
runs after the Message allowance one. `getSpendAllowance` sums the User's ledger
`cost_usd` over the current UTC month and compares it with `SPEND_ALLOWANCE_USD`; at the
budget the send is refused with 403 `SpendAllowanceReached`, whose message names the reset
(the first instant of the next UTC month). A Message answering a waiting Run is never
refused. `GET /api/chat/spend-allowance` reads the same function:
`{ capped, limit, used, remaining, resetsAt }`, or `{ capped: false }` for a Metered user or an Admin
([ADR-0037](./adr/0037-spend-allowance-and-own-key.md)).

### Client contract

A capped Guest receives a `403` carrying the shared error envelope (ADR-0011) with the
`MessageAllowanceReached` code. The message names the configured allowance:

```json
{
  "success": false,
  "error": "MessageAllowanceReached",
  "message": "Message allowance exceeded: a Guest can send at most 10 messages."
}
```

The client treats the `MessageAllowanceReached` code as the allowance wall and prompts the
Guest to register or sign in. It switches on the code, not the status: a plain `Forbidden`
is also a `403`. The send goes out through the generated `sendMessage`, whose axios
interceptor turns the envelope into an `AppError`, so `useChatStream` matches its code against
the generated `ErrorCode`. A new chat also reads the allowance before it creates its Session, so
a capped Guest never leaves an empty Session behind.

A Metered user (a Guest, or an unverified Registered user) sees the allowance before the
wall: `MessageAllowanceCounter`, directly above the chat input, reads "N of M messages
left" from `useAllowance`, which reads `useGetMessageAllowance`. The query runs only
for a Metered user, so a verified Registered user makes no request and sees nothing. While it
loads, or if it fails, the counter renders nothing and is not toasted (`meta.inlineError`):
the `403` stays the authority, so a failed read never blocks a send. At or below 30% of
`limit` remaining (at least one message), the counter turns into a warning, and a Guest gets
an inline "Register or sign in" link, the same action as the wall; an unverified user already
has the resend button in the verify-email reminder above it, so the counter adds none.

The wall is proactive. The Guest wall and the unverified user's "keep chatting" prompt both
key off one signal: `remaining` is `0`, or the last send was refused with
`MessageAllowanceReached`. At zero the wall takes the counter's place without waiting for a
refused send, and the `403` path stays the backstop for a stale count (another tab). The
composer is never disabled and a typed draft is kept.

The count is the server's live count, so the client keeps no counter of its own. The query is
never stale (`staleTime: 0`) and refetches on mount, on window focus (a second tab, a verified
email), when the send returns `202` (the server has stored the Message, so a reply that later
fails still counts), and after a refused send. An identity
change removes every query, so the next identity's allowance is read afresh.

## Email

Verification and password-reset emails go through **Resend** (ADR-0021). The lib builds
each message from one [React Email](https://react.email) layout
([`libs/auth/src/authEmailLayout.tsx`](../libs/auth/src/authEmailLayout.tsx)), configured per email in
[`libs/auth/src/authEmails.tsx`](../libs/auth/src/authEmails.tsx) and rendered to HTML plus a
plain-text part. The logo travels as an inline attachment (`cid:`) rather than a remote
image, so it shows without a hosted asset. The message goes to the
injected `sendEmail` (`EmailSender`); `createResendEmailSender`
([`libs/auth/src/resend.ts`](../libs/auth/src/resend.ts)) is the Resend implementation the
server passes in. Sends run as better-auth background tasks, so a response never waits on
Resend (no timing signal about which emails have accounts) and a failed send is logged as
`auth.library.log` rather than failing the request. Both links expire after an hour.
Requesting a reset or resending verification is rate-limited to 3 per minute; the client
shows a "wait a minute" message on the `429`.

Verification does not block sign-in: requiring it would stop sign-up from creating a
session, and the claim below runs on that session. Instead an unverified Registered user
keeps the Guest [message allowance](#message-allowance) until they verify. The client reads
`user.emailVerified` and shows them a "verify your email" prompt with a resend button,
which turns into "verify your email to keep chatting" once the allowance is spent.

Following a verification link signs its owner in. In a browser holding a different
Guest's session, that is a sign-in like any other, so the claim below moves that Guest's
sessions into the account.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as Server<br/>better-auth
  participant PG as Postgres
  participant R as Redis
  participant M as Resend

  C->>A: POST /api/auth/sign-up/email (Guest cookie)
  Note over A: password checked against HaveIBeenPwned
  A->>PG: insert users + account (credential)
  A->>PG: Claim: UPDATE sessions SET user_id = new WHERE user_id = Guest
  A->>PG: delete the Guest's users row
  A->>R: auth:* sign-in session + verification token
  A--)M: verification email (background task)
  A-->>C: signed in, email unverified
  Note over C: still Metered until verified
  C->>A: GET /api/auth/verify-email?token (link from the email)
  A->>PG: users.email_verified = true
  A-->>C: redirect to /auth/verify-email, signed in
```

A password reset runs the same way: `POST /api/auth/request-password-reset` emails a link,
the link opens `/auth/reset-password?token`, and `POST /api/auth/reset-password` sets the new
password, marks the email verified (the link proved it) and signs out every auth session.

The client pages better-auth redirects to:

| Page                    | Reached from                         | Shows                                                                            |
| ----------------------- | ------------------------------------ | -------------------------------------------------------------------------------- |
| `/auth/forgot-password` | "Forgot your password?" on sign-in   | Email form → "check your inbox" (same message whether or not the account exists) |
| `/auth/reset-password`  | The reset link (`?token` / `?error`) | New-password form, or "invalid or expired" with a link to request another        |
| `/auth/verify-email`    | The verification link (`?error`)     | Verified, or expired / invalid with a resend button                              |

## Social sign-in

Google and GitHub sign-in are better-auth `socialProviders`. The lib takes their OAuth
credentials as `socialProviders` in `createAuth()`; the server builds that from the
`GOOGLE_*` / `GITHUB_*` env vars ([`src/env/socialProviders.ts`](../apps/server/src/env/socialProviders.ts)),
enabling a provider only when both its id and secret are set. Either one alone fails boot.

Each provider's OAuth app registers the redirect URI
`<BETTER_AUTH_URL>/api/auth/callback/<provider>` — locally
`http://localhost:3000/api/auth/callback/google` and `…/github`.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as Server<br/>better-auth
  participant P as Google / GitHub
  participant PG as Postgres

  C->>A: POST /api/auth/sign-in/social {provider, callbackURL} (Guest cookie)
  A-->>C: {url}, Guest recorded in the OAuth state
  C->>P: browser follows url, user consents
  P->>A: redirect: GET /api/auth/callback/:provider?code&state
  A->>P: exchange code for profile + email
  A->>PG: find or create users + account (auto-link if both emails verified)
  A->>PG: Claim the Guest's Sessions, delete the Guest
  A-->>C: Set-Cookie, redirect to the chat root
  Note over C,A: on failure: redirect to /auth?error=code
```

The round trip, from the auth page's "Continue with Google / GitHub":

1. The client calls `signIn.social({ provider, callbackURL, errorCallbackURL })` with the
   chat root and `/auth` as absolute client URLs, and follows the returned `url`. A Guest's
   session cookie rides along; the anonymous plugin records the Guest in the OAuth state.
2. The provider redirects to `/api/auth/callback/<provider>`, which signs the user in and
   runs `onLinkAccount` — the same [claim](#account-linking) as email sign-in.
3. better-auth redirects to the chat root. The app loads afresh, `get-session` returns the
   Registered user, and the Guest's sessions are theirs.

A failure lands on `/auth?error=<code>`, which the page explains: `access_denied` (the user
cancelled at the provider), `account_not_linked` (the email already belongs to an account
better-auth will not link automatically — see [Provider auto-linking](#provider-auto-linking)), `email_not_found` (the provider shared
no email); any other code gets a generic message.
A callback with no usable OAuth state (`state_not_found`, …) never knew the client's
`errorCallbackURL`, so `createAuth`'s `errorURL` (better-auth's `onAPIError.errorURL`)
sends it to `/auth` too, instead of better-auth's own error page. The email a provider reports as verified
arrives verified, so that user is uncapped at once.

### Provider auto-linking

Not the Guest [claim](#account-linking): this is better-auth attaching a provider account to a
user that already exists.

When the provider's email matches an existing user with no account for that provider,
better-auth links the provider to that user automatically only if the provider reports the
email as verified **and** the local user's `emailVerified` is true. `createAuth` sets no
`requireLocalEmailVerified` or `trustedProviders`, so better-auth 1.7's default
(`requireLocalEmailVerified: true`, in `handleOAuthUserInfo`, `oauth2/link-account`) applies. Because verification is
not required to sign in ([ADR-0021](./adr/0021-resend-for-transactional-auth-email.md)),
an unverified email/password Registered user hits `account_not_linked`. Their way through:
sign in with the password, verify the email (the verification banner's
`ResendVerificationButton` resends the link if needed), then continue with Google or GitHub.
The next social sign-in links automatically; there is no separate linking step.

A test runs the social callback's linking step against an unverified
credential account and a provider-verified email: nothing is linked or created, so the attacker's password never
reaches the victim's sign-in.

The local check stays on deliberately. Without it, an attacker could pre-register a victim's
address with their own password; the victim's later Google sign-in would link into that
account, and the attacker's password would still open it (a pre-account-takeover). The
redirect carries only the error code, so `/auth` offers no resend of its own. If the pinned
`better-auth` version changes, re-check that default before relying on this section.

### The provider's Profile image

A user created through Google or GitHub gets the provider's profile image URL in `users.image`,
linked directly, never copied: it is their Profile image until they upload or remove one.
Nothing refreshes it later. `createAuth` sets each provider's `overrideUserInfoOnSignIn: false`
and `account.accountLinking.updateUserInfoOnLink: false` explicitly, so neither a later sign-in
nor linking a provider to an existing user can replace an uploaded Profile image. A Guest who
signs in socially becomes that provider's user, image included. An `image` with no
`profileImageKey` is a provider's: removing it clears the column and deletes no file
([ADR-0022](./adr/0022-supabase-storage-for-profile-images.md)).

## Account linking

When a Guest signs up or signs in — with email or through a social provider's callback —
better-auth's anonymous plugin fires
`onLinkAccount`, which calls `claimSessions(db, { fromUserId, toUserId })`
([`libs/auth/src/claim.ts`](../libs/auth/src/claim.ts)). It reassigns every
`sessions.userId` from the anonymous user to the newly linked account **before**
the anonymous row is deleted, so authenticating upgrades a Guest's history in place
instead of discarding it.

## Schema

better-auth owns the `user`, `session`, `account`, and `verification` models. In
[`libs/db/src/schema.ts`](../libs/db/src/schema.ts) the `users` table keeps its name
(`modelName: 'users'`) and carries better-auth's shape (`name`, `email`,
`emailVerified`, `image`, `isAnonymous`), plus `profileImageKey`, a server-only extra field
(`input: false`, `returned: false`) holding an uploaded Profile image's storage path; `session`, `account`, and `verification` are
new, and `device_code` holds the device authorization plugin's pending `nebula login` codes. `sessions.userId` is `NOT NULL` — every session has an owner. Migration
`0002` relocates existing password hashes into `account` and backfills `name`/`image`.
Schema changes go through the normal `pnpm --filter @nebula-chat/db db:generate` /
`db:migrate` flow; better-auth has no separate migrate step for the Drizzle adapter.

## Environment variables

Declared and validated in
[`apps/server/src/env.ts`](../apps/server/src/env.ts):

| Variable                  | Purpose                                                                        |
| ------------------------- | ------------------------------------------------------------------------------ |
| `BETTER_AUTH_SECRET`      | Signs sessions and the session cookie cache (required)                         |
| `BETTER_AUTH_URL`         | App base URL for better-auth cookies/redirects (required)                      |
| `RESEND_API_KEY`          | Resend API key for the verification and reset emails (required)                |
| `EMAIL_FROM`              | Their sender, `address` or `Name <address>` on a verified domain (required)    |
| `GUEST_MESSAGE_ALLOWANCE` | Guest `user`-message cap before registration is required (default `10`)        |
| `GOOGLE_CLIENT_ID`        | Google OAuth client id; with its secret, enables Google sign-in (optional)     |
| `GOOGLE_CLIENT_SECRET`    | Google OAuth client secret (optional; set both Google vars, or neither)        |
| `GITHUB_CLIENT_ID`        | GitHub OAuth app client id; with its secret, enables GitHub sign-in (optional) |
| `GITHUB_CLIENT_SECRET`    | GitHub OAuth app client secret (optional; set both GitHub vars, or neither)    |

## Not implemented

The following are configured on the same instance when added, and are deliberately
outside the current scope:

- Captcha on the anonymous / sign-up path.
- `@fastify/helmet` / CSRF hardening beyond better-auth's defaults.

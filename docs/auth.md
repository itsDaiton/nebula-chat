# Authentication

better-auth, configured once in [`libs/auth`](../libs/auth) and mounted by the server. The code and its tests say what each
endpoint does; `/api/auth/reference` lists better-auth's full catalogue, including endpoints this instance does not enable.
This file holds what neither can: why a setting is as it is, and what breaks if you change it.
Decisions: [ADR-0010](./adr/0010-better-auth-for-auth.md), [ADR-0021](./adr/0021-resend-for-transactional-auth-email.md),
[ADR-0027](./adr/0027-admin-role-two-factor-full-read-and-audit-log.md), [ADR-0028](./adr/0028-account-deletion-pending-deletion-and-purge.md),
[ADR-0029](./adr/0029-operator-cli-as-an-api-client.md), [ADR-0036](./adr/0036-every-route-declares-its-access-level.md).

```mermaid
stateDiagram-v2
  [*] --> Unauthenticated
  Unauthenticated --> Guest: the client asks for an anonymous session
  Guest --> Registered: sign up or sign in, email or social (Claim)
  state Registered {
    [*] --> Unverified: email sign-up
    [*] --> Verified: provider-verified email
    Unverified --> Verified: verification link or password reset
  }
  Registered --> Guest: sign out, sign out everywhere, account deletion
```

The server never creates a Guest on its own. Guests and Unverified users are Metered users.

## The client and the API must share a site

The session cookies are `SameSite=Lax`, so browsers drop them between two different _sites_ (registrable domains). Sign-in then
fails silently: the anonymous sign-in answers `200`, the cookie is lost, and every later request is a `401`. Two
`onrender.com` subdomains do **not** qualify (`onrender.com` is on the Public Suffix List), so production needs the API on a
subdomain of the client's own domain. `SameSite=None` is no way out: Safari and Brave block cross-site cookies.

## Storage and outages

- Accounts and password hashes live in Postgres, auth sessions and rate-limit counters in Redis: an outage may cost live
  sessions, never accounts. Unlike the chat cache, `authStore` lets Redis errors propagate.
- The `session_data` cookie caches the session for up to 5 minutes, so a revoked or banned User can stay signed in that long on
  another device. A check that must be exact (the admin gate, the CLI review) reads past the cache.
- The `/api/auth/*` route hijacks its reply, so a throw there never reaches `errorHandler`; the route logs and answers itself.

## Rate limits and the client's address

The key is `CF-Connecting-IP` alone: Cloudflare sets it in front of Render, while `X-Forwarded-For` keeps whatever the client sent
and would let anyone pick their own bucket. Without a resolvable address better-auth uses one bucket per path, so one burst
of sign-ins locks out everyone. Outside Render, run behind a proxy that sets the header. Limits: [rate-limits.md](./rate-limits.md).

## Why the rules are as they are

- **Verification does not block sign-in.** Requiring it would stop sign-up from creating the session the Claim runs on. An
  unverified User stays on the Guest's Message allowance instead.
- **Auto-linking needs both sides verified** (better-auth's default `requireLocalEmailVerified`). Without the local check an attacker
  could pre-register a victim's address and keep a working password after the victim signs in with Google. Re-check that default
  whenever the pinned `better-auth` version changes; a test covers it. The way through `account_not_linked`: sign in with the
  password, verify the email, then use the provider.
- **A new password is vetted before the reset token is spent,** because better-auth consumes the token first and hashes later. The
  same link can then be retried.
- **Account deletion always marks, never deletes.** A `token` in the body is refused because better-auth would honour it with a hard
  delete.
- **A pending User's sign-in checks the password first,** so its outcome never confirms an account to a stranger.
- **A provider's image is linked, never copied,** and no later sign-in may replace an uploaded one.
- **`twoFactorVerified` is our own session field.** better-auth leaves no mark on a session that passed a code, and a social or
  trusted-device sign-in skips the challenge. Signing in again therefore does not help an Admin who uses a provider; Settings → Security →
  **Verify a code** does.
- **Bearer tokens are read on `/get-session` and `/sign-out` only.** better-auth runs every before hook against the original request, so
  a hook that reads the session would miss one named by a bearer token and let the request through.
- **Reading a device code claims it** for that Admin, so the read is guarded like the approval.
- **Another User's row is `404`, never `403`,** so a gate never confirms that it exists. The admin gate does the same.
- **Emails go out as background tasks,** so response time says nothing about which addresses have accounts.

## OAuth apps

Each provider registers `<BETTER_AUTH_URL>/api/auth/callback/<provider>` as its redirect URI. Set a provider's id and secret together;
one alone fails boot.

## Not implemented

Captcha on the anonymous and sign-up paths; `@fastify/helmet` or CSRF hardening beyond better-auth's defaults.

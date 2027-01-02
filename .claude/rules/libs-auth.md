---
paths:
  - 'libs/auth/**'
---

# The auth lib

`libs/auth/src/auth.ts` is better-auth configuration only: it lists options and plugins and holds no branching.

- **One folder per feature.** Account deletion (`accountDeletion/`) and passwords (`passwords/`) each hold their rule,
  their hook and their tests. A new auth feature gets a folder, not another flat file beside `auth.ts`.
- **better-auth's unexported strings** (endpoint paths, the two-factor cookie names, the `HookContext` type, the
  credential-account lookup) live in `betterAuthInternals.ts`. A hook never spells `'/sign-in/email'` itself.
- **Who may act as an Admin** is `findAdminRefusal` (`admin/refusal.ts`). The CLI device approval and the server's
  `/api/admin/*` gate both call it; a second copy of those conditions is a bug waiting to disagree.
- **Sign out everywhere and the start of an Account deletion** call `onAuthSessionsRevoked` (`revocation/`), on which the server closes the
  User's Live channel sockets. A password reset or change revokes auth sessions without it.
- **Building an error** that more than one hook throws (Pending deletion's 403) is one function; hooks never rebuild it.
- A hook's logic is a named, exported function with a test. Only the thin `createAuthMiddleware` wrapper stays
  untested, so `auth.ts` is the only file left out of coverage.

# Rate limits

The numbers live in code: `rateLimit` options and `plugins/privilegedRoutes.ts` in the server, `utils/http/userLimit.ts` users, and
`AUTH_RATE_LIMIT_RULES` in `libs/auth/src/auth.ts` (better-auth's defaults cover its other paths). What the code does not say:

- **The key is `CF-Connecting-IP`.** It can be trusted only while every request passes an edge that sets it, as Render's does:
  [self-hosting.md](./self-hosting.md#the-clients-ip-address).
- **Fastify's counters are in memory, per server instance,** so more instances mean a higher limit. better-auth's and the per-User
  limits are in Redis and hold across instances.
- **A scope limit runs before the access gate, a route limit after it.** A wrong operator token counts toward `/api/internal/*`; an
  unauthenticated send does not count.
- **better-auth answers `429` with its own body and `X-Retry-After`,** not our error envelope.
- **Guest creation is limited because a fresh Guest is a fresh Message allowance.** Saving an Own key is limited because each save
  asks the provider whether the key works.
- **Opening a Live channel (`GET /api/live`, 60 a minute) is limited loosely:** a deploy drops every tab behind one address at once. The
  browser hides the `429`, so a refused tab sees an ordinary drop and tries again with backoff.
- **A User holds at most 10 Live channel sockets per server instance.** An 11th closes their oldest with 4008, and that tab reconnects only
  when it is next visible. This bounds what one Guest can hold, as the upgrade limit bounds only how fast they open.
- The Message and Spend allowances are quotas, not rate limits: they answer `403`. Chat has no per-User rate limit.

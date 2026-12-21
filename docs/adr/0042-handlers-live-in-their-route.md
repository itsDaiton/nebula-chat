# ADR-0042: A handler lives in its route; there is no controller layer

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** @itsDaiton
- **Related:** [ADR-0018](./0018-fastify-zod-openapi-named-schemas-env-free-spec.md) (the route's Zod schemas are the contract)

## Context

Every server module had a `<module>.controller.ts` between its routes and its service. Almost every handler was
"read the request, call the service, send the result". Being in another file, a handler could not see the route's schemas, so each
one restated them as `FastifyRequest<{ Params: P; Body: B }>` and nothing checked the restated types or the sent
value against the contract.

## Decision

1. **A handler is written inline in its route.** The Zod type provider then types `req` and `reply` from that
   route's own schemas. The `.controller.ts` layer is gone; the layers are types, validation, repository, service, routes.
2. **A handler only reads the request, calls the service and sends.** Anything more belongs in the service.

## Considered options

- **Keeping controllers and deriving their types from the route schemas.** Rejected: a second file and a generic per handler, to
  recover what inlining gives for free.
- **Dropping forwarding services as well.** Rejected: another module may call only a service, so a repository stays private to its module.

## Consequences

The compiler now rejects a handler that sends something its response schema does not allow. It found four such
mismatches when the layer was removed. Route files are longer, and a handler is tested through its route, as before.

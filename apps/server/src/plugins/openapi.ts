import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';
import { fastifyZodOpenApiPlugin, fastifyZodOpenApiTransformers } from 'fastify-zod-openapi';
import { env } from '@server/env';
import { DOCS_PREFIX } from '@server/plugins/authGate/accessLevel';
import { readPackageVersion } from '@server/utils/packageVersion';

const TAGS = [
  { name: 'Health', description: 'Liveness and readiness probes' },
  { name: 'Chat', description: 'Sending Messages and the message allowance' },
  { name: 'Streams', description: 'Reply streams, relayed as server-sent events' },
  { name: 'Sessions', description: 'Session management' },
  { name: 'Messages', description: 'Message management' },
  { name: 'Runs', description: "A Run's Brief and Steps, for its owner or an audited Admin" },
  { name: 'Models', description: 'The model catalog: Models, limits and prices' },
  { name: 'Own keys', description: "A Registered user's own provider keys" },
  { name: 'Profile image', description: "A Registered user's Profile image" },
  { name: 'Operator', description: 'Operations for whoever runs the deployment' },
  {
    name: 'Admin',
    description: 'The admin API, for Admins signed in with two-factor authentication',
  },
];

/**
 * The OpenAPI document and, while the docs are on, its Swagger UI and `/openapi.json`.
 * Boot fails on a route tagged with a name `TAGS` does not declare.
 */
export default fp(
  async (app) => {
    const declared = new Set(TAGS.map(({ name }) => name));
    const undeclared = new Set<string>();
    app.addHook('onRoute', (route) => {
      if (route.schema?.hide) return;
      for (const tag of route.schema?.tags ?? []) {
        if (!declared.has(tag)) undeclared.add(tag);
      }
    });
    app.addHook('onReady', () => {
      if (undeclared.size > 0) {
        throw new Error(
          `Route tags missing from the OpenAPI tag list in openapi.plugin.ts: ${[...undeclared].join(', ')}.`,
        );
      }
    });

    // Before @fastify/swagger: it collects the schemas carrying `.meta({ id })`,
    // which the transformers below emit as named components.
    await app.register(fastifyZodOpenApiPlugin);
    await app.register(swagger, {
      openapi: {
        // zod-openapi renders 3.1 at minimum.
        openapi: '3.1.0',
        info: {
          title: 'Nebula Chat API',
          version: readPackageVersion('../../openapi/package.json'),
          description: 'REST API for Nebula Chat',
          contact: { name: 'Nebula Chat' },
        },
        // Nothing reads it: the client sets its own base URL and /docs is same-origin.
        servers: [{ url: '/' }],
        tags: TAGS,
        components: {
          securitySchemes: {
            cookieAuth: {
              type: 'apiKey',
              in: 'cookie',
              name: 'better-auth.session_token',
            },
            // OPERATOR_TOKEN, sent as `Authorization: Bearer <token>`.
            operatorToken: { type: 'http', scheme: 'bearer' },
          },
        },
      },
      ...fastifyZodOpenApiTransformers,
    });

    // `swagger` above stays on either way: `generate:openapi` reads `app.swagger()`.
    if (env.API_DOCS_ENABLED) {
      await app.register(swaggerUi, {
        routePrefix: DOCS_PREFIX,
        // swagger-ui's own CSP, minus what is wrong behind helmet: framing is denied everywhere, and http dev must work.
        staticCSP: true,
        transformStaticCSP: (header) =>
          header
            .replace("frame-ancestors 'self'", "frame-ancestors 'none'")
            .replace('upgrade-insecure-requests;', '')
            .trim(),
      });
      // Public: the spec is the same for every caller.
      app.get('/openapi.json', { config: { access: 'public' }, schema: { hide: true } }, () =>
        app.swagger(),
      );
    }
  },
  { name: 'openapi' },
);

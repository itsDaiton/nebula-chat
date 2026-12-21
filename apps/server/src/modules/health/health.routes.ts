import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { apiRootSchema, healthSchema } from '@server/modules/health/health.validation';
import { neverShed } from '@server/plugins/underPressure.plugin';
import { jsonResponse } from '@server/utils/jsonResponse';

// Public: the health and root probes answer anyone, so a load balancer needs no credentials.
const healthRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('/', {
    config: { access: 'public' },
    schema: {
      summary: 'API root',
      description: 'Welcome endpoint — confirms the API is reachable.',
      tags: ['Health'],
      operationId: 'getApiRoot',
      response: {
        200: jsonResponse('API is reachable', apiRootSchema),
      },
    },
    handler: async () => ({ message: 'Welcome to the Nebula Chat API' }),
  });

  app.get('/health', {
    config: { access: 'public', ...neverShed },
    schema: {
      summary: 'Health check',
      description: 'Returns server liveness status and current UTC timestamp.',
      tags: ['Health'],
      operationId: 'getHealth',
      response: {
        200: jsonResponse('Server is healthy', healthSchema),
      },
    },
    handler: async () => ({ status: 'ok' as const, timestamp: new Date().toISOString() }),
  });
  done();
};

export default healthRoutes;

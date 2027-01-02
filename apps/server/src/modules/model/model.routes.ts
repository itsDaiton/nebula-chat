import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { modelCatalogResponseSchema } from '@server/modules/model/model.validation';
import { modelService } from '@server/modules/model/model.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

// The catalog only changes with a deploy, so an hour of staleness is harmless.
// Private: a shared cache would answer a caller with no session.
const CATALOG_CACHE_CONTROL = 'private, max-age=3600';

const modelRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'The model catalog: the Models a Session can be bound to, with their labels, limits and list prices (USD per million tokens), plus the catalog version and content hash',
      summary: 'Get the model catalog',
      tags: ['Models'],
      operationId: 'getModelCatalog',
      response: {
        200: jsonResponse('The model catalog', modelCatalogResponseSchema),
      },
    },
    config: { access: 'user' },
    handler: async (_req, reply) =>
      reply.header('Cache-Control', CATALOG_CACHE_CONTROL).send(modelService.getCatalog()),
  });
  done();
};

export default modelRoutes;

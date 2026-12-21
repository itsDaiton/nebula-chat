import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  changeLogLevelSchema,
  logLevelChangeResponseSchema,
  logLevelServiceQuerySchema,
  logLevelReportsResponseSchema,
} from '@server/modules/logLevel/logLevel.validation';
import { logLevelService } from '@server/modules/logLevel/logLevel.service';
import { jsonResponse } from '@server/utils/jsonResponse';

const logLevelRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        "Report the root log level and every component's, with the expiry and operator of any runtime change, from every running instance of the service (the server unless `service` says the worker). Each instance answers for itself; one that does not answer within 2 seconds is left out, so `receivers` exceeds the number of reports.",
      summary: 'Get log levels',
      tags: ['Operator'],
      operationId: 'getLogLevels',
      querystring: logLevelServiceQuerySchema,
      response: {
        200: jsonResponse('The levels each instance applies', logLevelReportsResponseSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'operator' },
    handler: async (req) => logLevelService.read(req.query.service),
  });

  app.post('', {
    schema: {
      description:
        "Change the root log level, or one component's, on every running instance of the service (the server unless `service` says the worker). It reverts to the boot-time level after `ttlSeconds`.",
      summary: 'Change log level',
      // orval.config.ts excludes this tag: the browser client gets no hook for it.
      tags: ['Operator'],
      operationId: 'changeLogLevel',
      body: changeLogLevelSchema,
      response: {
        202: jsonResponse(
          'Change sent to every instance of the service',
          logLevelChangeResponseSchema,
        ),
        400: jsonResponse('Invalid request body', errorEnvelopeSchema),
      },
    },
    config: { access: 'operator' },
    handler: async (req, reply) => reply.status(202).send(await logLevelService.change(req.body)),
  });
  done();
};

export default logLevelRoutes;

import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { logLevelService } from '@server/modules/logLevel/logLevel.service';
import { adminChangeLogLevelSchema } from '@server/modules/admin/logLevels/logLevels.validation';
import {
  logLevelChangeResponseSchema,
  logLevelReportsResponseSchema,
  logLevelServiceQuerySchema,
} from '@server/modules/logLevel/logLevel.validation';
import { adminLogLevelsService } from '@server/modules/admin/logLevels/logLevels.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/jsonResponse';

const adminLogLevelsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        "Report the root log level and every component's, with the expiry and setter of any temporary change, from every running instance of the service (the server unless `service` says the worker). An instance that does not answer within 2 seconds is left out, so `receivers` exceeds the number of reports.",
      summary: 'Get log levels',
      tags: ['Admin'],
      operationId: 'getAdminLogLevels',
      querystring: logLevelServiceQuerySchema,
      response: {
        200: jsonResponse('The levels each instance applies', logLevelReportsResponseSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => logLevelService.read(req.query.service),
  });

  app.post('', {
    schema: {
      description:
        "Change the root log level, or one component's, on every running instance of the service for `ttlSeconds`, or with `revert` return it to the boot-time level. The services log the change under the acting Admin's name, and it is recorded in the Audit log as `log_level.changed` before it is sent.",
      summary: 'Change log level',
      tags: ['Admin'],
      operationId: 'changeAdminLogLevel',
      body: adminChangeLogLevelSchema,
      response: {
        202: jsonResponse(
          'Change sent to every instance of the service',
          logLevelChangeResponseSchema,
        ),
        400: jsonResponse('Invalid request body', errorEnvelopeSchema),
        409: jsonResponse('A revert with no temporary change to revert', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req, reply) => {
      const { id, name } = getSessionData(req).user;
      return reply
        .status(202)
        .send(await adminLogLevelsService.changeLogLevel(req.body, { id, name }));
    },
  });
  done();
};

export default adminLogLevelsRoutes;

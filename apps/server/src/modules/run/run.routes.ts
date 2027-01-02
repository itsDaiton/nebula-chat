import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { runIdParamsSchema, runResponseSchema } from '@server/modules/run/run.validation';
import { runService } from '@server/modules/run/run.service';
import { isActingAdmin } from '@server/plugins/authGate/gates';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const runRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('/:runId', {
    schema: {
      description:
        'Retrieve one of the caller’s own Runs with its Brief and every Step, in execution order, each with its full input and output. An Admin whose auth session passed two-factor authentication may read any Run; that read is recorded in the Audit log, and fails if the entry cannot be written.',
      summary: 'Get Run by ID',
      tags: ['Runs'],
      operationId: 'getRun',
      params: runIdParamsSchema,
      response: {
        200: jsonResponse('The Run and its Steps', runResponseSchema),
        400: jsonResponse('Invalid Run ID format', errorEnvelopeSchema),
        404: jsonResponse('Run not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      runService.getRun(req.params.runId, {
        userId: getSessionData(req).user.id,
        isActingAdmin: () => isActingAdmin(req),
      }),
  });
  done();
};

export default runRoutes;

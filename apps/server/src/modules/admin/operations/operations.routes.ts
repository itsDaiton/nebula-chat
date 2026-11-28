import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { adminOperationsController } from '@server/modules/admin/operations/operations.controller';
import { operationsResponseSchema } from '@server/modules/admin/operations/operations.validation';
import { adminErrors } from '@server/modules/admin/shared/adminErrors';
import { jsonResponse } from '@server/utils/jsonResponse';

const adminOperationsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        "Report whether the worker is answering, each job queue's counts and the latest failed jobs, as Redis holds them now. Worker liveness counts the instances that answer the log-level read within 2 seconds, so reading never wakes a sleeping worker, and nothing is enqueued. A failed job carries only its id, queue, time, attempts, error and Run id, never its payload. Requires an Admin whose auth session passed two-factor authentication.",
      summary: 'Get operations',
      tags: ['Admin'],
      operationId: 'getAdminOperations',
      response: {
        200: jsonResponse(
          'Worker liveness, queue counts and the latest failed jobs',
          operationsResponseSchema,
        ),
        ...adminErrors(),
        503: jsonResponse('Redis did not answer (`Unavailable`)', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: adminOperationsController.getOperations,
  });
  done();
};

export default adminOperationsRoutes;

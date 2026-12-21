import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { operationsResponseSchema } from '@server/modules/admin/operations/operations.validation';
import { REPORT_TIMEOUT_SECONDS } from '@server/modules/logLevel/logLevel.validation';
import { adminOperationsService } from '@server/modules/admin/operations/operations.service';
import { jsonResponse } from '@server/utils/jsonResponse';

const adminOperationsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description: `Report whether the worker is answering, each job queue's counts and the latest failed jobs, as Redis holds them now. Worker liveness counts the instances that answer the log-level read within ${REPORT_TIMEOUT_SECONDS} seconds, so reading never wakes a sleeping worker, and nothing is enqueued. A failed job carries only its id, queue, time, attempts, error and Run id, never its payload.`,
      summary: 'Get operations',
      tags: ['Admin'],
      operationId: 'getAdminOperations',
      response: {
        200: jsonResponse(
          'Worker liveness, queue counts and the latest failed jobs',
          operationsResponseSchema,
        ),
        503: jsonResponse('Redis did not answer (`Unavailable`)', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async () => adminOperationsService.getOperations(),
  });
  done();
};

export default adminOperationsRoutes;

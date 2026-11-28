import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { adminRunsController } from '@server/modules/admin/runs/runs.controller';
import {
  adminRunListPageSchema,
  listRunsQuerySchema,
} from '@server/modules/admin/runs/runs.validation';
import { adminErrors } from '@server/modules/admin/shared/adminErrors';
import { jsonResponse } from '@server/utils/jsonResponse';

const adminRunsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Runs across all Users, newest first by default, filtered by status, owner and start time, and sorted by start, duration, tokens or cost, a page at a time. Listing is not a content read, so nothing is audited; opening a Run is (`GET /api/runs/{runId}`). Requires an Admin whose auth session passed two-factor authentication.',
      summary: 'List Runs',
      tags: ['Admin'],
      operationId: 'listAllRuns',
      querystring: listRunsQuerySchema,
      response: {
        200: jsonResponse('A page of Runs', adminRunListPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminRunsController.listRuns,
  });
  done();
};

export default adminRunsRoutes;

import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  adminRunListPageSchema,
  listRunsQuerySchema,
} from '@server/modules/admin/runs/runs.validation';
import { adminRunsService } from '@server/modules/admin/runs/runs.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const adminRunsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Runs across all Users, newest first by default, filtered by status, owner and start time, and sorted by start, duration, tokens or cost, a page at a time. Listing is not a content read, so nothing is audited; opening a Run is (`GET /api/runs/{runId}`).',
      summary: 'List Runs',
      tags: ['Admin'],
      operationId: 'listAllRuns',
      querystring: listRunsQuerySchema,
      response: {
        200: jsonResponse('A page of Runs', adminRunListPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => adminRunsService.listRuns(req.query),
  });
  done();
};

export default adminRunsRoutes;

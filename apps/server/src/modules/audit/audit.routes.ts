import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { auditPageSchema, listAuditQuerySchema } from '@server/modules/audit/audit.validation';
import { auditService } from '@server/modules/audit/audit.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const auditRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Audit log entries, newest first, filtered by actor, action, target and time range, a page at a time.',
      summary: 'List Audit log',
      tags: ['Admin'],
      operationId: 'listAuditEntries',
      querystring: listAuditQuerySchema,
      response: {
        200: jsonResponse('A page of Audit log entries', auditPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => auditService.list(req.query),
  });
  done();
};

export default auditRoutes;

import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  adminSessionDetailSchema,
  adminSessionListPageSchema,
  listSessionsQuerySchema,
  sessionIdParamsSchema,
} from '@server/modules/admin/sessions/sessions.validation';
import { adminSessionsService } from '@server/modules/admin/sessions/sessions.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const adminSessionsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Sessions across all Users, most recently active first by default, filtered by a title search, owner, Model and archived state, a page at a time. Listing is not a content read, so nothing is audited.',
      summary: 'List Sessions',
      tags: ['Admin'],
      operationId: 'listAllSessions',
      querystring: listSessionsQuerySchema,
      response: {
        200: jsonResponse('A page of Sessions', adminSessionListPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => adminSessionsService.listSessions(req.query),
  });

  app.get('/:id', {
    schema: {
      description:
        'Read any Session with all its Messages, oldest first, and record the read in the Audit log. If the Audit entry cannot be written the request fails.',
      summary: 'Read a Session',
      tags: ['Admin'],
      operationId: 'readSession',
      params: sessionIdParamsSchema,
      response: {
        200: jsonResponse('The Session and its Messages', adminSessionDetailSchema),
        400: jsonResponse('Invalid id', errorEnvelopeSchema),
        404: jsonResponse('No Session has that id', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) =>
      adminSessionsService.readSession(req.params.id, getSessionData(req).user.id),
  });
  done();
};

export default adminSessionsRoutes;

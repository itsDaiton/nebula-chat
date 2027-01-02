import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { adminSessionPageSchema } from '@server/modules/admin/sessions/sessions.validation';
import {
  listUserSessionsQuerySchema,
  listUsersQuerySchema,
  userDetailSchema,
  userIdParamsSchema,
  userPageSchema,
} from '@server/modules/admin/users/users.validation';
import { adminUsersService } from '@server/modules/admin/users/users.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const adminUsersRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Users, newest first by default, filtered by one or more statuses and a name or email search, a page at a time. Guests are left out unless `status` names `guest`.',
      summary: 'List Users',
      tags: ['Admin'],
      operationId: 'listUsers',
      querystring: listUsersQuerySchema,
      response: {
        200: jsonResponse('A page of Users', userPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => adminUsersService.listUsers(req.query),
  });

  app.get('/:id', {
    schema: {
      description:
        'Read one User: status, two-factor state, ban, Sessions and messages sent, and timestamps.',
      summary: 'Get a User',
      tags: ['Admin'],
      operationId: 'getUser',
      params: userIdParamsSchema,
      response: {
        200: jsonResponse('The User', userDetailSchema),
        400: jsonResponse('Invalid id', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => adminUsersService.getUser(req.params.id),
  });

  app.get('/:id/sessions', {
    schema: {
      description:
        "List a User's Sessions, archived ones included and marked, newest first, a page at a time. Listing is not a content read, so it writes no Audit entry.",
      summary: "List a User's Sessions",
      tags: ['Admin'],
      operationId: 'listUserSessions',
      params: userIdParamsSchema,
      querystring: listUserSessionsQuerySchema,
      response: {
        200: jsonResponse('A page of Sessions', adminSessionPageSchema),
        400: jsonResponse('Invalid id or query', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => adminUsersService.listUserSessions(req.params.id, req.query),
  });
  done();
};

export default adminUsersRoutes;

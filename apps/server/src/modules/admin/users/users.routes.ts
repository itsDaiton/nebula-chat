import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { adminSessionPageSchema } from '@server/modules/admin/sessions/sessions.validation';
import { adminErrors } from '@server/modules/admin/shared/adminErrors';
import { adminUsersController } from '@server/modules/admin/users/users.controller';
import {
  listUserSessionsQuerySchema,
  listUsersQuerySchema,
  userDetailSchema,
  userIdParamsSchema,
  userPageSchema,
} from '@server/modules/admin/users/users.validation';
import { jsonResponse } from '@server/utils/jsonResponse';

const adminUsersRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'List Users, newest first by default, filtered by one or more statuses and a name or email search, a page at a time. Guests are left out unless `status` names `guest`. Requires an Admin whose auth session passed two-factor authentication.',
      summary: 'List Users',
      tags: ['Admin'],
      operationId: 'listUsers',
      querystring: listUsersQuerySchema,
      response: {
        200: jsonResponse('A page of Users', userPageSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminUsersController.listUsers,
  });

  app.get('/:id', {
    schema: {
      description:
        'Read one User: status, two-factor state, ban, Sessions and messages sent, and timestamps. Requires an Admin whose auth session passed two-factor authentication.',
      summary: 'Get a User',
      tags: ['Admin'],
      operationId: 'getUser',
      params: userIdParamsSchema,
      response: {
        200: jsonResponse('The User', userDetailSchema),
        400: jsonResponse('Invalid id', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminUsersController.getUser,
  });

  app.get('/:id/sessions', {
    schema: {
      description:
        "List a User's Sessions, archived ones included and marked, newest first, a page at a time. Listing is not a content read, so it writes no Audit entry. Requires an Admin whose auth session passed two-factor authentication.",
      summary: "List a User's Sessions",
      tags: ['Admin'],
      operationId: 'listUserSessions',
      params: userIdParamsSchema,
      querystring: listUserSessionsQuerySchema,
      response: {
        200: jsonResponse('A page of Sessions', adminSessionPageSchema),
        400: jsonResponse('Invalid id or query', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminUsersController.listUserSessions,
  });
  done();
};

export default adminUsersRoutes;

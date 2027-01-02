import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  adminEmailParamsSchema,
  adminSchema,
  adminsSchema,
  grantAdminSchema,
} from '@server/modules/admin/admins/admins.validation';
import { adminsService } from '@server/modules/admin/admins/admins.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

// Built per route: the spec generator emits an empty schema for a response object it has already seen.
const noSuchEmail = () =>
  jsonResponse(
    'Missing, wrong or unset operator token, or no user has that email',
    errorEnvelopeSchema,
  );

const adminsRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description: 'List every Admin.',
      summary: 'List Admins',
      tags: ['Operator'],
      operationId: 'listAdmins',
      response: {
        200: jsonResponse('Every Admin, oldest account first', adminsSchema),
      },
    },
    config: { access: 'operator' },
    handler: async () => adminsService.list(),
  });

  app.post('', {
    schema: {
      description:
        'Make a verified Registered user an Admin, and record it in the Audit log with the Operator as actor. This is how the first Admin is made.',
      summary: 'Grant Admin',
      tags: ['Operator'],
      operationId: 'grantAdmin',
      body: grantAdminSchema,
      response: {
        201: jsonResponse('The user is now an Admin', adminSchema),
        400: jsonResponse(
          'Invalid body, or the user is a Guest, unverified or banned',
          errorEnvelopeSchema,
        ),
        409: jsonResponse('The user is already an Admin', errorEnvelopeSchema),
        404: noSuchEmail(),
      },
    },
    config: { access: 'operator' },
    handler: async (req, reply) =>
      reply.status(201).send(await adminsService.grant(req.body.email)),
  });

  app.delete('/:email', {
    schema: {
      description:
        'Take the Admin role from a user, and record it in the Audit log with the Operator as actor.',
      summary: 'Revoke Admin',
      tags: ['Operator'],
      operationId: 'revokeAdmin',
      params: adminEmailParamsSchema,
      response: {
        204: { description: 'The user is no longer an Admin' },
        400: jsonResponse('Invalid email', errorEnvelopeSchema),
        409: jsonResponse('The user is not an Admin', errorEnvelopeSchema),
        404: noSuchEmail(),
      },
    },
    config: { access: 'operator' },
    handler: async (req, reply) => {
      await adminsService.revoke(req.params.email);
      return reply.status(204).send();
    },
  });
  done();
};

export default adminsRoutes;

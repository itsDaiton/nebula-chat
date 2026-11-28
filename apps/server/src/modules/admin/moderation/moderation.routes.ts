import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { adminModerationController } from '@server/modules/admin/moderation/moderation.controller';
import {
  banUserSchema,
  setRoleSchema,
} from '@server/modules/admin/moderation/moderation.validation';
import { adminErrors } from '@server/modules/admin/shared/adminErrors';
import { userIdParamsSchema } from '@server/modules/admin/users/users.validation';
import { jsonResponse } from '@server/utils/jsonResponse';

// Under `/api/admin/users`, beside the reads in `users/`.
const adminModerationRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.post('/:id/restore', {
    schema: {
      description:
        'Restore a User in Pending deletion in full, and record it in the Audit log. Requires an Admin whose auth session passed two-factor authentication.',
      summary: 'Restore a User',
      tags: ['Admin'],
      operationId: 'restoreUser',
      params: userIdParamsSchema,
      response: {
        204: { description: 'The User is no longer pending deletion' },
        400: jsonResponse('Invalid id', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        409: jsonResponse('The User is not pending deletion', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminModerationController.restoreUser,
  });

  const cacheNote =
    'Sessions are revoked through Redis secondary storage; a cookie-cache holder may stay signed in for up to five minutes, as with Sign out everywhere.';

  app.post('/:id/role', {
    schema: {
      description: `Grant or revoke the Admin role, and record it in the Audit log. A Guest, an unverified or a banned user cannot become an Admin (\`NotEligibleForAdmin\`), and the last Admin cannot be revoked (\`LastAdmin\`). Requires an Admin whose auth session passed two-factor authentication.`,
      summary: 'Grant or revoke Admin',
      tags: ['Admin'],
      operationId: 'setUserRole',
      params: userIdParamsSchema,
      body: setRoleSchema,
      response: {
        204: { description: 'The role is changed' },
        400: jsonResponse('Invalid id or body', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        409: jsonResponse(
          'Already (or not) an Admin (`Conflict`), not eligible (`NotEligibleForAdmin`) or the last Admin (`LastAdmin`)',
          errorEnvelopeSchema,
        ),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminModerationController.setRole,
  });

  app.post('/:id/ban', {
    schema: {
      description: `Ban a User with an optional reason (shown to them), an optional internal note (Admins only) and an optional end time, revoke every auth session of theirs, and record it in the Audit log. Their sign-in then fails with the reason (never the note) and end time until the ban ends or is lifted. The last Admin cannot be banned (\`LastAdmin\`). ${cacheNote} Requires an Admin whose auth session passed two-factor authentication.`,
      summary: 'Ban a User',
      tags: ['Admin'],
      operationId: 'banUser',
      params: userIdParamsSchema,
      body: banUserSchema,
      response: {
        204: { description: 'The User is banned' },
        400: jsonResponse(
          'Invalid id or body, or the Admin banning themselves',
          errorEnvelopeSchema,
        ),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        409: jsonResponse(
          'Already banned (`Conflict`) or the last Admin (`LastAdmin`)',
          errorEnvelopeSchema,
        ),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminModerationController.banUser,
  });

  app.post('/:id/unban', {
    schema: {
      description:
        'Lift a ban, and record it in the Audit log. Requires an Admin whose auth session passed two-factor authentication.',
      summary: 'Unban a User',
      tags: ['Admin'],
      operationId: 'unbanUser',
      params: userIdParamsSchema,
      response: {
        204: { description: 'The User is no longer banned' },
        400: jsonResponse('Invalid id', errorEnvelopeSchema),
        404: jsonResponse('No User has that id', errorEnvelopeSchema),
        409: jsonResponse('The User is not banned', errorEnvelopeSchema),
        ...adminErrors(),
      },
    },
    config: { access: 'admin' },
    handler: adminModerationController.unbanUser,
  });
  done();
};

export default adminModerationRoutes;

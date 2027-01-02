import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { mockSessionService } from '@server/modules/mockSession/mockSession.service';
import { mockSessionOptionsSchema } from '@server/modules/mockSession/mockSession.validation';
import { isActingAdmin } from '@server/plugins/authGate/gates';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const mockSessionRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('', {
    schema: {
      description:
        'Whether the caller may start a Mock Session, whose replies come from a script and cost nothing, and the scenarios it can play',
      summary: 'Get Mock Session options',
      tags: ['Sessions'],
      operationId: 'getMockSessionOptions',
      response: {
        200: jsonResponse('What the caller may start', mockSessionOptionsSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req, reply) =>
      reply.status(200).send(await mockSessionService.getOptions(() => isActingAdmin(req))),
  });
  done();
};

export default mockSessionRoutes;

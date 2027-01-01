import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { liveOriginHook } from '@server/modules/live/live.hook';
import { liveService } from '@server/modules/live/live.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';

const liveRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.route({
    method: 'GET',
    url: '',
    websocket: true,
    // OpenAPI cannot describe a WebSocket; its messages are `LiveEvent` in `@nebula-chat/contracts`.
    schema: { hide: true },
    // Fresh, or a revoked User reloading the tab would get a socket that outlives the revoke by an hour.
    config: {
      access: 'user',
      freshSession: true,
      rateLimit: { max: 60, timeWindow: '1 minute' },
    },
    onRequest: liveOriginHook,
    handler: (socket, req) => liveService.connect(socket, getSessionData(req).user.id, req.log),
  });
  done();
};

export default liveRoutes;

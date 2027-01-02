import Fastify from 'fastify';
import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import type { Logger } from '@nebula-chat/otel';
import { validatorCompiler } from 'fastify-zod-openapi';
import { errorHandler } from '@server/errors/error.handler';
import { logger } from '@server/logger';
import healthRoutes from '@server/modules/health/health.routes';
import chatRoutes from '@server/modules/chat/chat.routes';
import liveRoutes from '@server/modules/live/live.routes';
import runRoutes from '@server/modules/run/run.routes';
import sessionRoutes from '@server/modules/session/session.routes';
import streamRoutes from '@server/modules/stream/stream.routes';
import messageRoutes from '@server/modules/message/message.routes';
import mockSessionRoutes from '@server/modules/mockSession/mockSession.routes';
import modelRoutes from '@server/modules/model/model.routes';
import ownKeyRoutes from '@server/modules/ownKey/ownKey.routes';
import profileImageRoutes from '@server/modules/profileImage/profileImage.routes';
import privilegedRoutes from '@server/plugins/privilegedRoutes.plugin';
import { registerPlugins } from '@server/plugins';
import { logController } from '@server/plugins/logController';
import { lazySerializerCompiler } from '@server/utils/lazySerializerCompiler';
import { resolveTrustProxy } from '@server/utils/trustProxy';

export type BuildAppOptions = {
  /**
   * Logger the Fastify instance is built with. `src/server.ts` passes the same
   * instance it hands to `initTelemetry`, so the process runs one Pino logger.
   */
  logger?: Logger;
};

export const buildApp = async (options?: BuildAppOptions): Promise<FastifyInstance> => {
  // Widened to FastifyBaseLogger: Fastify infers its logger generic from this value, and the concrete Pino type would specialise the instance.
  const loggerInstance: FastifyBaseLogger = options?.logger ?? logger;

  const app = Fastify({
    // Fastify owns request ids and `req.log`; its own request lines are off (`logController`) in favour of `http.request.completed` (ADR-0017, ADR-0007).
    // `loggerInstance`, not `logger`: since Fastify v5 `logger` takes only a boolean or Pino config.
    loggerInstance,
    logController,
    trustProxy: resolveTrustProxy(),
    // Without it `app.close()` waits on SSE and keep-alive sockets, so a dev reload keeps the port bound.
    forceCloseConnections: true,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(lazySerializerCompiler);

  await registerPlugins(app);

  app.setErrorHandler(errorHandler);

  await app.register(healthRoutes);
  await app.register(chatRoutes, { prefix: '/api' });
  await app.register(sessionRoutes, { prefix: '/api/sessions' });
  await app.register(messageRoutes, { prefix: '/api/messages' });
  await app.register(mockSessionRoutes, { prefix: '/api/mock-session' });
  await app.register(modelRoutes, { prefix: '/api/models' });
  await app.register(runRoutes, { prefix: '/api/runs' });
  await app.register(streamRoutes, { prefix: '/api/streams' });
  await app.register(profileImageRoutes, { prefix: '/api/profile-image' });
  await app.register(ownKeyRoutes, { prefix: '/api/own-keys' });
  await app.register(liveRoutes, { prefix: '/api/live' });
  await app.register(privilegedRoutes);

  return app;
};

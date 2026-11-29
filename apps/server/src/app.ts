import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import type { Logger } from '@nebula-chat/otel';
import { serializerCompiler, validatorCompiler } from 'fastify-zod-openapi';
import { corsOptions } from '@server/config/cors.config';
import { errorHandler } from '@server/errors/error.handler';
import { logger } from '@server/logger';
import healthRoutes from '@server/modules/health/health.routes';
import chatRoutes from '@server/modules/chat/chat.routes';
import runRoutes from '@server/modules/run/run.routes';
import sessionRoutes from '@server/modules/session/session.routes';
import streamRoutes from '@server/modules/stream/stream.routes';
import messageRoutes from '@server/modules/message/message.routes';
import modelRoutes from '@server/modules/models/models.routes';
import ownKeyRoutes from '@server/modules/ownKey/ownKey.routes';
import profileImageRoutes from '@server/modules/profileImage/profileImage.routes';
import authGate from '@server/plugins/authGate.plugin';
import dbPlugin from '@server/plugins/db.plugin';
import openapiPlugin from '@server/plugins/openapi.plugin';
import privilegedRoutes from '@server/plugins/privilegedRoutes.plugin';
import originCheck from '@server/plugins/originCheck.plugin';
import rateLimitPlugin from '@server/plugins/rateLimit.plugin';
import redisPlugin from '@server/plugins/redis.plugin';
import securityHeaders from '@server/plugins/securityHeaders.plugin';
import underPressurePlugin from '@server/plugins/underPressure.plugin';
import requestLogging from '@server/plugins/requestLogging.plugin';
import { logController } from '@server/utils/logController';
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
  app.setSerializerCompiler(serializerCompiler);

  // First, so its root-level hooks wrap every route registered after it.
  await app.register(requestLogging);

  await app.register(dbPlugin);
  await app.register(redisPlugin);
  await app.register(authGate);
  await app.register(sensible);
  await app.register(cors, corsOptions);
  await app.register(securityHeaders);
  await app.register(originCheck);
  await app.register(rateLimitPlugin);

  await app.register(openapiPlugin);
  await app.register(underPressurePlugin);

  app.setErrorHandler(errorHandler);

  await app.register(healthRoutes);
  await app.register(chatRoutes, { prefix: '/api' });
  await app.register(sessionRoutes, { prefix: '/api/sessions' });
  await app.register(messageRoutes, { prefix: '/api/messages' });
  await app.register(modelRoutes, { prefix: '/api/models' });
  await app.register(runRoutes, { prefix: '/api/runs' });
  await app.register(streamRoutes, { prefix: '/api/streams' });
  await app.register(profileImageRoutes, { prefix: '/api/profile-image' });
  await app.register(ownKeyRoutes, { prefix: '/api/own-keys' });
  await app.register(privilegedRoutes);

  return app;
};

import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import type { FastifyInstance } from 'fastify';
import { corsOptions } from '@server/config/cors.config';
import authGate from '@server/plugins/authGate.plugin';
import dbPlugin from '@server/plugins/db.plugin';
import openapiPlugin from '@server/plugins/openapi.plugin';
import originCheck from '@server/plugins/originCheck.plugin';
import rateLimitPlugin from '@server/plugins/rateLimit.plugin';
import redisPlugin from '@server/plugins/redis.plugin';
import requestLogging from '@server/plugins/requestLogging.plugin';
import securityHeaders from '@server/plugins/securityHeaders.plugin';
import underPressurePlugin from '@server/plugins/underPressure.plugin';
import websocketPlugin from '@server/plugins/websocket.plugin';

// Order matters: each plugin's hooks wrap only what is registered after it.
export const registerPlugins = async (app: FastifyInstance) => {
  // First, so its root-level hooks wrap every route registered after it.
  await app.register(requestLogging);

  // Before any route, so an upgrade to one that is no WebSocket is closed.
  await app.register(websocketPlugin);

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
};

import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import type { FastifyInstance } from 'fastify';
import { corsOptions } from '@server/config/cors';
import authGate from '@server/plugins/authGate/plugin';
import dbPlugin from '@server/plugins/db';
import openapiPlugin from '@server/plugins/openapi';
import originCheck from '@server/plugins/originCheck';
import rateLimitPlugin from '@server/plugins/rateLimit';
import redisPlugin from '@server/plugins/redis';
import requestLogging from '@server/plugins/requestLogging';
import securityHeaders from '@server/plugins/securityHeaders';
import underPressurePlugin from '@server/plugins/underPressure';
import websocketPlugin from '@server/plugins/websocket';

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

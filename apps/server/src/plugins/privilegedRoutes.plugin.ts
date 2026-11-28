import type { FastifyPluginAsync } from 'fastify';
import adminsRoutes from '@server/modules/admin/admins/admins.routes';
import adminRoutes from '@server/modules/admin/admin.routes';
import logLevelRoutes from '@server/modules/logLevel/logLevel.routes';

const INTERNAL_RATE_LIMIT = { max: 10, timeWindow: '1 minute' };
const ADMIN_RATE_LIMIT = { max: 120, timeWindow: '1 minute' };

// `/api/internal/*` and `/api/admin/*`, one rate-limit bucket per scope. An instance hook runs before the gate's route hook, so a wrong token counts too.
const privilegedRoutes: FastifyPluginAsync = async (app) => {
  await app.register(async (internal) => {
    internal.addHook('onRequest', internal.rateLimit(INTERNAL_RATE_LIMIT));
    await internal.register(logLevelRoutes, { prefix: '/api/internal/log-level' });
    await internal.register(adminsRoutes, { prefix: '/api/internal/admins' });
  });
  await app.register(async (admin) => {
    admin.addHook('onRequest', admin.rateLimit(ADMIN_RATE_LIMIT));
    await admin.register(adminRoutes, { prefix: '/api/admin' });
  });
};

export default privilegedRoutes;

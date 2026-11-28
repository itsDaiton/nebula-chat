import type { FastifyPluginAsync } from 'fastify';
import adminLogLevelsRoutes from '@server/modules/admin/logLevels/logLevels.routes';
import adminModerationRoutes from '@server/modules/admin/moderation/moderation.routes';
import adminOperationsRoutes from '@server/modules/admin/operations/operations.routes';
import adminOverviewRoutes from '@server/modules/admin/overview/overview.routes';
import adminRunsRoutes from '@server/modules/admin/runs/runs.routes';
import adminSessionsRoutes from '@server/modules/admin/sessions/sessions.routes';
import usageRoutes from '@server/modules/admin/usage/usage.routes';
import adminUsersRoutes from '@server/modules/admin/users/users.routes';
import auditRoutes from '@server/modules/audit/audit.routes';

// Every `/api/admin/*` feature; the order is the spec's path order.
const adminRoutes: FastifyPluginAsync = async (app) => {
  await app.register(adminOverviewRoutes, { prefix: '/overview' });
  await app.register(usageRoutes, { prefix: '/usage' });
  await app.register(adminUsersRoutes, { prefix: '/users' });
  await app.register(adminModerationRoutes, { prefix: '/users' });
  await app.register(adminRunsRoutes, { prefix: '/runs' });
  await app.register(adminSessionsRoutes, { prefix: '/sessions' });
  await app.register(auditRoutes, { prefix: '/audit' });
  await app.register(adminLogLevelsRoutes, { prefix: '/log-levels' });
  await app.register(adminOperationsRoutes, { prefix: '/operations' });
};

export default adminRoutes;

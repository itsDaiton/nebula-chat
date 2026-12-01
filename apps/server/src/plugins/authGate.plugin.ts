import fp from 'fastify-plugin';
import { applyAccessLevels } from '@server/plugins/authGate/accessHook';
import { mountAuthRoutes } from '@server/plugins/authGate/authRoutes';

/**
 * Gates every route by its Access level and mounts better-auth's `/api/auth/*`. The pieces live in `authGate/`:
 * `sessionData` (what controllers read), `gates`, `operatorGate`, `accessLevel`, `accessHook` and `authRoutes`.
 */
export default fp(
  async (app) => {
    app.decorateRequest('sessionData', null);
    applyAccessLevels(app);
    await mountAuthRoutes(app);
  },
  { name: 'authGate' },
);

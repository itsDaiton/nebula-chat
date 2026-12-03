import { createServiceLogger } from '@nebula-chat/otel';
import { env } from '@server/env';

/**
 * The server's single Pino instance, shared by `buildApp`, `app.log` and every `req.log` (ADR-0007).
 * Import it only where no `req.log` is in scope: startup, shutdown, Redis, Postgres and better-auth.
 */
export const {
  logger,
  serviceName: SERVICE_NAME,
  instanceId: INSTANCE_ID,
} = createServiceLogger('server', env);

import { createServiceLogger } from '@nebula-chat/otel';
import { env } from '@worker/env';

/** The worker's single Pino instance; a job logs through a child bound to its IDs. */
export const {
  logger,
  serviceName: SERVICE_NAME,
  instanceId: INSTANCE_ID,
} = createServiceLogger('worker', env);

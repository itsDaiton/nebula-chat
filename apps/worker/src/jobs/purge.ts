import { PURGE_QUEUE, purgeJobSchema } from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { executePurge } from '@worker/purge/executePurge';
import type { PurgeDeps } from '@worker/purge/executePurge';

// Throws when a User could not be Purged so BullMQ retries; the rest are already erased.
export const createPurgeProcessor = defineProcessor<typeof purgeJobSchema, PurgeDeps>({
  queue: PURGE_QUEUE,
  label: 'Purge',
  schema: purgeJobSchema,
  run: async (_payload, { deps, logger }) => {
    const counts = await executePurge({ ...deps, logger });
    if (counts.failed > 0) throw new Error(`Purge left ${counts.failed} User(s) behind`);
  },
});

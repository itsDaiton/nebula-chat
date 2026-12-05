import { OWN_KEY_REWRAP_QUEUE, ownKeyRewrapJobSchema } from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { rewrapOwnKeys } from '@worker/ownKeys/rewrapOwnKeys';
import type { RewrapDeps } from '@worker/ownKeys/rewrapOwnKeys';

// Throws when a key could not be re-wrapped so BullMQ retries; the rest are already done.
export const createOwnKeyRewrapProcessor = defineProcessor<
  typeof ownKeyRewrapJobSchema,
  RewrapDeps
>({
  queue: OWN_KEY_REWRAP_QUEUE,
  label: OWN_KEY_REWRAP_QUEUE,
  schema: ownKeyRewrapJobSchema,
  run: async (_payload, { deps, logger }) => {
    const failed = await rewrapOwnKeys({ ...deps, logger });
    if (failed > 0) throw new Error(`Re-wrap left ${failed} Own key(s) behind`);
  },
});

import { OWN_KEY_VALIDATION_QUEUE, ownKeyValidationJobSchema } from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { validateOwnKey } from '@worker/ownKeys/validateOwnKey';
import type { ValidateOwnKeyDeps } from '@worker/ownKeys/validateOwnKey';

// Throws when the provider cannot answer, so BullMQ retries; a payload breaking the contract is logged and dropped.
export const createOwnKeyValidationProcessor = defineProcessor<
  typeof ownKeyValidationJobSchema,
  ValidateOwnKeyDeps
>({
  queue: OWN_KEY_VALIDATION_QUEUE,
  label: OWN_KEY_VALIDATION_QUEUE,
  schema: ownKeyValidationJobSchema,
  attributes: (job) => ({ 'nebula.own_key.id': job.ownKeyId }),
  run: (payload, { deps, logger }) => validateOwnKey(payload.ownKeyId, { ...deps, logger }),
});

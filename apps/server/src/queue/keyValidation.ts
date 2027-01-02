import { OWN_KEY_VALIDATION_QUEUE, ownKeyValidationJobSchema } from '@nebula-chat/contracts';
import type { OwnKeyValidationJob } from '@nebula-chat/contracts';
import { publish } from '@server/queue/publish';
import { pingWorker } from '@server/queue/workerPing';
import type { RequestLogger } from '@server/utils/http/requestLogger';

/** Asks the worker to check a stored Own key against its provider, then pings it awake. */
export const enqueueOwnKeyValidation = async (
  job: OwnKeyValidationJob,
  logger: RequestLogger,
): Promise<void> => {
  await publish(
    OWN_KEY_VALIDATION_QUEUE,
    'own-key-validation',
    ownKeyValidationJobSchema.parse(job),
  );
  void pingWorker(logger);
};

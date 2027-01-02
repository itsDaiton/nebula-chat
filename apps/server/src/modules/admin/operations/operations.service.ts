import { WORKER_PRESENCE_CHANNEL } from '@nebula-chat/contracts';
import { ServiceUnavailableError } from '@nebula-chat/errors';
import { redis } from '@server/redis';
import { withDeadline } from '@server/utils/time/deadline';
import { adminOperationsRepository } from '@server/modules/admin/operations/operations.repository';

// BullMQ and the subscriber queue commands while Redis is down, so the read is cut off, not awaited.
const OPERATIONS_DEADLINE_MS = 5_000;

export const adminOperationsService = {
  // A publish resolves to how many workers are subscribed, so counting them wakes none.
  async getOperations() {
    try {
      const [queues, instances] = await withDeadline(
        Promise.all([
          adminOperationsRepository.inspectQueues(),
          redis.pubsub.publish(WORKER_PRESENCE_CHANNEL, ''),
        ]),
        OPERATIONS_DEADLINE_MS,
        'Redis did not answer in time',
      );
      return {
        worker: { status: instances > 0 ? 'answering' : 'not_answering', instances },
        ...queues,
      } as const;
    } catch (cause) {
      throw new ServiceUnavailableError('Redis did not answer, so the queues cannot be read.', {
        cause,
      });
    }
  },
};

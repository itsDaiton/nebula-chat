import { ServiceUnavailableError } from '@nebula-chat/errors';
import { logLevelService } from '@server/modules/logLevel/logLevel.service';
import { withDeadline } from '@server/utils/withDeadline';
import { adminOperationsRepository } from '@server/modules/admin/operations/operations.repository';

// BullMQ and the subscriber queue commands while Redis is down, so the read is cut off, not awaited.
const OPERATIONS_DEADLINE_MS = 5_000;

export const adminOperationsService = {
  // Liveness comes from the log-level read, which only running instances answer, so a sleeping worker stays asleep.
  async getOperations() {
    try {
      const [queues, { reports }] = await withDeadline(
        Promise.all([adminOperationsRepository.inspectQueues(), logLevelService.read('worker')]),
        OPERATIONS_DEADLINE_MS,
        'Redis did not answer in time',
      );
      const instances = reports.length;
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

import type { Operations } from '@/libs/api/generated/model/operations';
import { resources } from '@/resources';
import { formatCount } from '@/shared/utils/format/number';

const { breakdown: text, queueNames } = resources.admin.operations;

/** A job count's total across the queues, and which queues it comes from. */
export const queueBreakdown = (queues: Operations['queues'], count: 'waiting' | 'failed') => {
  const holding = queues.filter((queue) => queue[count] > 0);

  return {
    total: holding.reduce((sum, queue) => sum + queue[count], 0),
    note:
      holding
        .map((queue) => text.queue(formatCount(queue[count]), queueNames[queue.name]))
        .join(', ') || text.none,
  };
};

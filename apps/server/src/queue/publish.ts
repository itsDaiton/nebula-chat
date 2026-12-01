import type { JobsOptions } from 'bullmq';
import { injectTraceContext, SpanKind, withSpan } from '@nebula-chat/otel';
import { queue } from '@server/queue/queues';

// The enqueue is a producer span whose context rides in the payload.
export const publish = async (
  name: string,
  jobName: string,
  payload: object,
  options?: JobsOptions,
): Promise<void> => {
  await withSpan(
    `${name} publish`,
    {
      kind: SpanKind.PRODUCER,
      attributes: {
        'messaging.system': 'bullmq',
        'messaging.destination.name': name,
        'messaging.operation.type': 'publish',
      },
    },
    () => {
      const data = { ...payload, ...injectTraceContext() };
      return options ? queue(name).add(jobName, data, options) : queue(name).add(jobName, data);
    },
  );
};

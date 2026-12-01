import { Queue } from 'bullmq';
import { redis } from '@server/redis';

const queues = new Map<string, Queue>();

// Built on first use: BullMQ connects as soon as a Queue exists, and nothing that only
// builds the app (the OpenAPI script, route tests) should open a Redis connection.
export const queue = (name: string): Queue => {
  let existing = queues.get(name);
  if (!existing) {
    existing = new Queue(name, {
      connection: redis.dedicatedConnection(),
      // Finished jobs are only bookkeeping: the reply is in Postgres and on its stream.
      defaultJobOptions: { removeOnComplete: 1_000, removeOnFail: 1_000 },
    });
    queues.set(name, existing);
  }
  return existing;
};

export const closeQueue = async (): Promise<void> => {
  await Promise.all([...queues.values()].map((q) => q.close()));
};

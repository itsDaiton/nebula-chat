import { Queue, Worker } from 'bullmq';
import type { DefaultJobOptions, Processor } from 'bullmq';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { redis } from '@worker/redis';

// Production Redis bills per command: a new job still wakes the blocked fetch at once, and a crashed job is
// retried within 5 minutes instead of 30 seconds (NEB-987).
const idlePolling = { drainDelay: 5 * 60, stalledInterval: 5 * 60_000 };

// Every worker and queue is registered for its error log and for shutdown here, so a new job is one entry.
export const createBootRegistry = (logger: Logger) => {
  const closers: Array<() => Promise<void>> = [];
  return {
    // BullMQ blocks on its connection, so each worker gets a dedicated one.
    startWorker: (spec: {
      queue: string;
      label: string;
      processor: Processor;
      concurrency?: number;
    }): void => {
      const worker = new Worker(spec.queue, spec.processor, {
        ...idlePolling,
        connection: redis.dedicatedConnection(),
        ...(spec.concurrency !== undefined && { concurrency: spec.concurrency }),
      });
      worker.on('error', (err) => {
        // `warn`: the connection's own `redis.connection.failed` line is the outage's error.
        logEvent(
          componentLogger(logger, 'redis'),
          'warn',
          'job.queue.failed',
          { err },
          `${spec.label} queue error`,
        );
      });
      closers.push(() => worker.close());
    },
    openQueue: (name: string, defaultJobOptions: DefaultJobOptions): Queue => {
      const queue = new Queue(name, { connection: redis.dedicatedConnection(), defaultJobOptions });
      closers.push(() => queue.close());
      return queue;
    },
    closeAll: async (): Promise<void> => {
      await Promise.all(closers.map((close) => close()));
    },
  };
};

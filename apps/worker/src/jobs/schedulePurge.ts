import { PURGE_QUEUE, purgeJobId } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';

type PurgeQueue = {
  add: (name: string, data: object, options: { jobId: string }) => Promise<unknown>;
};

const DAY_MS = 24 * 60 * 60 * 1000;
// Fixed, off-peak UTC; the Purge window is days wide, so the hour carries no meaning (ADR-0031).
const PURGE_HOUR_UTC = 3;

const lastDue = (now: number): number => {
  const today = new Date(now).setUTCHours(PURGE_HOUR_UTC, 0, 0, 0);
  return today > now ? today - DAY_MS : today;
};

/** Enqueues the Purge last due, in case the worker slept through it, then one a day; returns what stops it. */
export const schedulePurge = (queue: PurgeQueue, logger: Logger): (() => void) => {
  let timer: NodeJS.Timeout;

  const enqueueDue = (): void => {
    const due = lastDue(Date.now());
    // The day is the job's id, so a restart or a second instance adds nothing.
    queue.add(PURGE_QUEUE, {}, { jobId: purgeJobId(new Date(due)) }).catch((err: unknown) => {
      logEvent(logger, 'warn', 'job.queue.failed', { err }, 'Could not enqueue the Purge');
    });
    timer = setTimeout(enqueueDue, due + DAY_MS - Date.now());
  };
  enqueueDue();

  return () => clearTimeout(timer);
};

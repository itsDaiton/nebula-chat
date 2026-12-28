import { captureLogger } from '@nebula-chat/otel/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schedulePurge } from '@worker/jobs/schedulePurge';

const HOUR = 60 * 60 * 1000;
const { logger } = captureLogger();

/** Keeps one job per id, as BullMQ does. */
const fakeQueue = () => {
  const ids = new Set<string>();
  return {
    ids,
    add: async (_name: string, _data: object, { jobId }: { jobId: string }) => ids.add(jobId),
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('schedulePurge', () => {
  it.each([
    ['after the hour', '2026-06-15T09:00:00.000Z', 'purge-2026-06-15'],
    ['on the hour', '2026-06-15T03:00:00.000Z', 'purge-2026-06-15'],
    ['before the hour', '2026-06-15T02:59:00.000Z', 'purge-2026-06-14'],
  ])('enqueues the Purge last due when the worker starts %s', (_when, now, jobId) => {
    vi.setSystemTime(new Date(now));
    const queue = fakeQueue();

    const stop = schedulePurge(queue, logger);

    expect([...queue.ids]).toEqual([jobId]);
    stop();
  });

  it('enqueues one more at 03:00 UTC each day', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    const stop = schedulePurge(queue, logger);

    await vi.advanceTimersByTimeAsync(18 * HOUR - 1);
    expect(queue.ids.size).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect([...queue.ids]).toEqual(['purge-2026-06-15', 'purge-2026-06-16']);
    await vi.advanceTimersByTimeAsync(24 * HOUR);
    expect([...queue.ids].at(-1)).toBe('purge-2026-06-17');
    stop();
  });

  it('adds nothing when the worker restarts on the same day', () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    schedulePurge(queue, logger)();
    vi.setSystemTime(new Date('2026-06-15T20:00:00.000Z'));

    schedulePurge(queue, logger)();

    expect(queue.ids.size).toBe(1);
  });

  it('enqueues nothing once stopped', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    schedulePurge(queue, logger)();

    await vi.advanceTimersByTimeAsync(48 * HOUR);

    expect(queue.ids.size).toBe(1);
  });

  it('still enqueues the next day after the queue refused one', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    let isDown = true;
    const stop = schedulePurge(
      {
        add: (...args) =>
          isDown ? Promise.reject(new Error('Redis is down')) : queue.add(...args),
      },
      logger,
    );
    await vi.advanceTimersByTimeAsync(0);
    isDown = false;

    await vi.advanceTimersByTimeAsync(18 * HOUR);

    expect([...queue.ids]).toEqual(['purge-2026-06-16']);
    stop();
  });
});

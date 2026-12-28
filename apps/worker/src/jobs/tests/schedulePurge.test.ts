import { captureLogger, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schedulePurge } from '@worker/jobs/schedulePurge';

const HOUR = 60 * 60 * 1000;

const fakeQueue = () => {
  const ids: string[] = [];
  return {
    ids,
    add: async (_name: string, _data: object, { jobId }: { jobId: string }) => ids.push(jobId),
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('schedulePurge', () => {
  it('enqueues the Purge of the day before when the worker starts before 03:00 UTC', () => {
    vi.setSystemTime(new Date('2026-06-15T02:59:00.000Z'));
    const queue = fakeQueue();

    schedulePurge(queue, captureLogger().logger);

    expect(queue.ids).toEqual(['purge-2026-06-14']);
  });

  it('enqueues at boot, then one more at 03:00 UTC each day', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    schedulePurge(queue, captureLogger().logger);

    await vi.advanceTimersByTimeAsync(18 * HOUR - 1);
    expect(queue.ids).toEqual(['purge-2026-06-15']);
    await vi.advanceTimersByTimeAsync(1);
    expect(queue.ids).toEqual(['purge-2026-06-15', 'purge-2026-06-16']);
    await vi.advanceTimersByTimeAsync(24 * HOUR);
    expect(queue.ids).toEqual(['purge-2026-06-15', 'purge-2026-06-16', 'purge-2026-06-17']);
  });

  it('enqueues nothing once stopped', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    const stop = schedulePurge(queue, captureLogger().logger);

    stop();
    await vi.advanceTimersByTimeAsync(48 * HOUR);

    expect(queue.ids).toEqual(['purge-2026-06-15']);
  });

  it('warns when the queue refuses a Purge, and still enqueues the next day', async () => {
    vi.setSystemTime(new Date('2026-06-15T09:00:00.000Z'));
    const queue = fakeQueue();
    const { logger, lines } = captureLogger();
    const add = vi.fn(queue.add).mockRejectedValueOnce(new Error('Redis is down'));

    schedulePurge({ add }, logger);
    await vi.advanceTimersByTimeAsync(18 * HOUR);

    expect(eventLines(lines, 'job.queue.failed')).toMatchObject([{ level: LEVEL.warn }]);
    expect(queue.ids).toEqual(['purge-2026-06-16']);
  });
});

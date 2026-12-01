import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { captureLogger, captureSpans, eventLines, LEVEL } from '@nebula-chat/otel/testing';

const bull = vi.hoisted(() => ({
  constructed: [] as { name: string; options: unknown }[],
  add: vi.fn(async () => ({ id: '1' })),
  getJob: vi.fn(),
  getJobCounts: vi.fn<(name: string) => Promise<Record<string, number>>>(async () => ({})),
  getFailed: vi.fn<(name: string) => Promise<unknown[]>>(async () => []),
  close: vi.fn(async () => undefined),
}));

// BullMQ is the boundary: a Queue that records what it is given.
vi.mock('bullmq', () => ({
  Queue: class {
    add = bull.add;
    getJob = bull.getJob;
    close = bull.close;
    getJobCounts = () => bull.getJobCounts(this.name);
    getFailed = () => bull.getFailed(this.name);
    constructor(
      readonly name: string,
      options: unknown,
    ) {
      bull.constructed.push({ name, options });
    }
  },
}));

vi.mock('@server/redis', () => ({
  redis: { dedicatedConnection: vi.fn(() => ({ dedicated: true })) },
}));

import { pingWorker } from '@server/queue/workerPing';

const spans = captureSpans();
afterAll(() => spans.stop());

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.clearAllMocks();
  spans.reset();
  fetchMock.mockResolvedValue(new Response('{"status":"ok"}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pingWorker', () => {
  it('logs a failed ping as a warning and never rejects', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));
    const { logger, lines } = captureLogger();

    await expect(pingWorker(logger)).resolves.toBeUndefined();
    expect(eventLines(lines, 'worker.ping.failed')).toMatchObject([{ level: LEVEL.warn }]);
  });

  it('counts an unhealthy answer as a failed ping, without retrying a permanent one', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 404 }));
    const { logger, lines } = captureLogger();

    await pingWorker(logger);

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(eventLines(lines, 'worker.ping.failed')).toMatchObject([
      { err: expect.objectContaining({ message: 'Worker /health answered 404' }) },
    ]);
  });

  describe('when the edge answers 429 or 5xx instead of waking the worker', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('tries again and stays quiet once the worker answers', async () => {
      fetchMock
        .mockResolvedValueOnce(new Response('slow down', { status: 429 }))
        .mockResolvedValueOnce(new Response('{"status":"ok"}', { status: 200 }));
      const { logger, lines } = captureLogger();

      const done = pingWorker(logger);
      await vi.runAllTimersAsync();
      await done;

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(lines).toEqual([]);
    });

    it('gives up after three tries and logs who answered', async () => {
      fetchMock.mockImplementation(async () =>
        Response.json(
          { error: 'rate limited' },
          { status: 429, headers: { server: 'cloudflare' } },
        ),
      );
      const { logger, lines } = captureLogger();

      const done = pingWorker(logger);
      await vi.runAllTimersAsync();
      await done;

      expect(fetchMock).toHaveBeenCalledTimes(3);
      const [line] = eventLines(lines, 'worker.ping.failed');
      expect(eventLines(lines, 'worker.ping.failed')).toHaveLength(1);
      expect(line).toMatchObject({
        err: expect.objectContaining({
          message: expect.stringMatching(/answered 429.*server: cloudflare.*rate limited/s),
        }),
      });
    });
  });

  it('logs nothing when the worker answers', async () => {
    const { logger, lines } = captureLogger();

    await pingWorker(logger);

    expect(lines).toEqual([]);
  });
});

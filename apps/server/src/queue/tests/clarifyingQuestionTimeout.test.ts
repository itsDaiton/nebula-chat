import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { captureLogger, captureSpans, eventLines } from '@nebula-chat/otel/testing';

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

import {
  removeClarifyingQuestionTimeout,
  promoteClarifyingQuestionTimeout,
} from '@server/queue/clarifyingQuestionTimeout';

const QUESTION_ID = '66666666-6666-4666-8666-666666666666';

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

describe('the Clarifying question timeout job', () => {
  const JOB_ID = `clarifying-question-timeout-${QUESTION_ID}`;

  it('is looked up by its question id and removed once the answer settles the wait', async () => {
    const remove = vi.fn(async () => undefined);
    bull.getJob.mockResolvedValueOnce({ remove });

    await removeClarifyingQuestionTimeout(QUESTION_ID, captureLogger().logger);

    expect(bull.getJob).toHaveBeenCalledWith(JOB_ID);
    expect(remove).toHaveBeenCalledOnce();
  });

  it('tolerates a job that is already active or gone when removing it', async () => {
    bull.getJob.mockResolvedValueOnce({ remove: vi.fn().mockRejectedValue(new Error('locked')) });
    await expect(
      removeClarifyingQuestionTimeout(QUESTION_ID, captureLogger().logger),
    ).resolves.toBeUndefined();

    bull.getJob.mockResolvedValueOnce(undefined);
    await expect(
      removeClarifyingQuestionTimeout(QUESTION_ID, captureLogger().logger),
    ).resolves.toBeUndefined();
  });

  it('is promoted to fire now on a cancel, and the sleeping worker is pinged', async () => {
    const promote = vi.fn(async () => undefined);
    bull.getJob.mockResolvedValueOnce({ promote });

    await promoteClarifyingQuestionTimeout(QUESTION_ID, captureLogger().logger);

    expect(promote).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('tolerates a job that is no longer delayed when promoting it', async () => {
    bull.getJob.mockResolvedValueOnce({
      promote: vi.fn().mockRejectedValue(new Error('not delayed')),
    });

    await expect(
      promoteClarifyingQuestionTimeout(QUESTION_ID, captureLogger().logger),
    ).resolves.toBeUndefined();
  });

  it('logs a failure that is not the wait having ended, and still resolves', async () => {
    bull.getJob.mockResolvedValueOnce({
      remove: vi.fn().mockRejectedValue(new Error('redis down')),
    });
    const { logger, lines } = captureLogger();

    await expect(removeClarifyingQuestionTimeout(QUESTION_ID, logger)).resolves.toBeUndefined();

    expect(eventLines(lines, 'job.queue.failed')).toHaveLength(1);
  });

  it('stays quiet when the wait had simply ended', async () => {
    bull.getJob.mockResolvedValueOnce({ remove: vi.fn().mockRejectedValue(new Error('locked')) });
    const { logger, lines } = captureLogger();

    await removeClarifyingQuestionTimeout(QUESTION_ID, logger);

    expect(eventLines(lines, 'job.queue.failed')).toHaveLength(0);
  });
});

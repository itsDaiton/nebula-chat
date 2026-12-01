import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  DIRECT_REPLY_QUEUE,
  RUN_QUEUE,
} from '@nebula-chat/contracts';
import { captureSpans } from '@nebula-chat/otel/testing';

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

import { adminOperationsRepository } from '@server/modules/admin/operations/operations.repository';

const job = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  messageId: '33333333-3333-4333-8333-333333333333',
  streamId: '44444444-4444-4444-8444-444444444444',
};

const RUN_ID = '55555555-5555-4555-8555-555555555555';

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

describe('adminOperationsRepository.inspectQueues', () => {
  const failedJob = (id: string, finishedOn: number, data: unknown) => ({
    id,
    finishedOn,
    timestamp: finishedOn - 1_000,
    attemptsMade: 3,
    failedReason: `boom ${id}`,
    data,
  });

  it('counts each inspected queue without pinging the worker or adding a job', async () => {
    bull.getJobCounts.mockImplementation(async (name) =>
      name === RUN_QUEUE
        ? { waiting: 1, active: 1, delayed: 0, failed: 4 }
        : { waiting: 0, active: 0, delayed: name === DIRECT_REPLY_QUEUE ? 2 : 1, failed: 0 },
    );

    const { queues } = await adminOperationsRepository.inspectQueues();

    expect(queues).toEqual([
      { name: DIRECT_REPLY_QUEUE, waiting: 0, active: 0, delayed: 2, failed: 0 },
      { name: RUN_QUEUE, waiting: 1, active: 1, delayed: 0, failed: 4 },
      { name: CLARIFYING_QUESTION_TIMEOUT_QUEUE, waiting: 0, active: 0, delayed: 1, failed: 0 },
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(bull.add).not.toHaveBeenCalled();
  });

  it('keeps only the Run id from a failed job payload', async () => {
    bull.getFailed.mockImplementation(async (name) =>
      name === RUN_QUEUE
        ? [failedJob('7', 2_000, { ...job, runId: RUN_ID, traceparent: 'secret-trace' })]
        : [],
    );

    const { failedJobs } = await adminOperationsRepository.inspectQueues();

    expect(failedJobs).toEqual([
      {
        id: '7',
        queue: RUN_QUEUE,
        failedAt: new Date(2_000),
        attemptsMade: 3,
        error: 'boom 7',
        runId: RUN_ID,
      },
    ]);
  });

  it('gives a job with an unparsable payload no Run id', async () => {
    bull.getFailed.mockImplementation(async (name) =>
      name === RUN_QUEUE
        ? [failedJob('8', 2_000, { runId: 'not-a-uuid' }), failedJob('9', 1_000, null)]
        : [],
    );

    const { failedJobs } = await adminOperationsRepository.inspectQueues();

    expect(failedJobs.map(({ id, runId }) => ({ id, runId }))).toEqual([
      { id: '8', runId: null },
      { id: '9', runId: null },
    ]);
  });

  it('merges failed jobs across queues, newest first, and keeps the latest 20', async () => {
    bull.getFailed.mockImplementation(async (name) => {
      const offset = name === RUN_QUEUE ? 0 : name === DIRECT_REPLY_QUEUE ? 1 : 2;
      return Array.from({ length: 10 }, (_, index) => {
        const at = (10 - index) * 3 + offset;
        return failedJob(`${name}-${at}`, at, { ...job });
      });
    });

    const { failedJobs } = await adminOperationsRepository.inspectQueues();

    expect(failedJobs).toHaveLength(20);
    expect(failedJobs.slice(0, 3).map(({ id }) => id)).toEqual([
      `${CLARIFYING_QUESTION_TIMEOUT_QUEUE}-32`,
      `${DIRECT_REPLY_QUEUE}-31`,
      `${RUN_QUEUE}-30`,
    ]);
    const times = failedJobs.map(({ failedAt }) => failedAt.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });
});

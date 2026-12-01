import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RUN_QUEUE } from '@nebula-chat/contracts';
import { captureLogger, captureSpans } from '@nebula-chat/otel/testing';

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

import { enqueueRun } from '@server/queue/run';

const job = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  messageId: '33333333-3333-4333-8333-333333333333',
  streamId: '44444444-4444-4444-8444-444444444444',
};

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

describe('enqueueRun', () => {
  const runJob = { ...job, runId: '55555555-5555-4555-8555-555555555555' };

  it('adds the job to the Run queue, apart from Direct replies', async () => {
    await enqueueRun(runJob, captureLogger().logger);

    expect(bull.constructed.map(({ name }) => name)).toContain(RUN_QUEUE);
    expect(bull.add).toHaveBeenCalledWith(
      'run',
      { ...runJob, traceparent: expect.stringMatching(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/) },
      expect.anything(),
    );
  });

  it('has BullMQ retry the job with exponential backoff, so a crashed Run resumes', async () => {
    await enqueueRun(runJob, captureLogger().logger);

    expect(bull.add).toHaveBeenCalledWith('run', expect.anything(), {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5_000 },
    });
  });

  it('refuses a payload that breaks the contract, enqueuing nothing', async () => {
    await expect(
      enqueueRun({ ...runJob, runId: 'not-a-uuid' }, captureLogger().logger),
    ).rejects.toThrow();
    expect(bull.add).not.toHaveBeenCalled();
  });

  it("pings the worker's /health so a sleeping worker wakes up", async () => {
    await enqueueRun(runJob, captureLogger().logger);

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  });
});

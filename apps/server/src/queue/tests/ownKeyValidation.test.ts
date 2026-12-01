import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OWN_KEY_VALIDATION_QUEUE } from '@nebula-chat/contracts';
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

import { enqueueOwnKeyValidation } from '@server/queue/ownKeyValidation';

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

describe('enqueueOwnKeyValidation', () => {
  const validation = { ownKeyId: '66666666-6666-4666-8666-666666666666' };

  it('adds the id to its own queue, carrying nothing else', async () => {
    await enqueueOwnKeyValidation(validation, captureLogger().logger);

    expect(bull.constructed.map(({ name }) => name)).toContain(OWN_KEY_VALIDATION_QUEUE);
    expect(bull.add).toHaveBeenCalledWith('own-key-validation', {
      ...validation,
      traceparent: expect.any(String),
    });
  });

  it('refuses an id that is not a UUID, enqueuing nothing', async () => {
    await expect(
      enqueueOwnKeyValidation({ ownKeyId: 'nope' }, captureLogger().logger),
    ).rejects.toThrow();
    expect(bull.add).not.toHaveBeenCalled();
  });
});

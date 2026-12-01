import { beforeEach, describe, expect, it, vi } from 'vitest';

const bull = vi.hoisted(() => ({
  constructed: [] as { name: string; options: unknown }[],
  close: vi.fn(async () => undefined),
}));

// BullMQ is the boundary: a Queue that records what it is given.
vi.mock('bullmq', () => ({
  Queue: class {
    close = bull.close;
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

import { closeQueue, queue } from '@server/queue/queues';

beforeEach(() => {
  vi.clearAllMocks();
  bull.constructed.length = 0;
});

describe('queue', () => {
  it('builds a queue once, on first use, on a dedicated connection', () => {
    expect(bull.constructed).toHaveLength(0);

    const first = queue('registry-test');

    expect(queue('registry-test')).toBe(first);
    expect(bull.constructed).toEqual([
      {
        name: 'registry-test',
        options: {
          connection: { dedicated: true },
          defaultJobOptions: { removeOnComplete: 1_000, removeOnFail: 1_000 },
        },
      },
    ]);
  });
});

describe('closeQueue', () => {
  it('closes every queue that exists', async () => {
    queue('registry-test');
    await closeQueue();

    expect(bull.close).toHaveBeenCalled();
  });
});

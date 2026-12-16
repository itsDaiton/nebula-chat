import { beforeEach, describe, expect, it, vi } from 'vitest';

const replyStreams = vi.hoisted(() => ({
  requestCancel: vi.fn(async () => undefined),
  requestRunCancel: vi.fn(async () => undefined),
  saveOwner: vi.fn(async () => undefined),
  findOwner: vi.fn(async () => 'user-1' as string | null),
  open: vi.fn(() => ({ read: vi.fn(), close: vi.fn() })),
}));

vi.mock('@server/redis', () => ({ redis: { replyStreams } }));

import { streamRepository } from '@server/modules/stream/stream.repository';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('streamRepository', () => {
  it("raises a stream's and a Run's cancel flag with the server's TTL", async () => {
    await streamRepository.requestCancel('stream-1');
    await streamRepository.requestRunCancel('run-1');

    expect(replyStreams.requestCancel).toHaveBeenCalledWith('stream-1', 900);
    expect(replyStreams.requestRunCancel).toHaveBeenCalledWith('run-1', 900);
  });
});

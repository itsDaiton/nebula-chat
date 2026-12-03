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

  it('forwards the owner record and the reader to the lib', async () => {
    await streamRepository.saveOwner('stream-1', 'user-1');

    await expect(streamRepository.findOwner('stream-1')).resolves.toBe('user-1');
    expect(replyStreams.saveOwner).toHaveBeenCalledWith('stream-1', 'user-1');

    streamRepository.open('stream-1');
    expect(replyStreams.open).toHaveBeenCalledWith('stream-1');
  });
});

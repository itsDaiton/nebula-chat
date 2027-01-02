import type { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const increment = vi.hoisted(() => vi.fn());

vi.mock('@server/redis', () => ({ redis: { authStore: { increment } } }));
vi.mock('@server/plugins/authGate/sessionData', () => ({
  getSessionData: () => ({ user: { id: 'user-1' } }),
}));

import { perUserLimit } from '@server/utils/http/userLimit.hook';

const hook = perUserLimit({ key: 'things', limit: 2, action: 'make', subject: 'things' });
const run = () => hook.call({} as never, {} as FastifyRequest, {} as never);

describe('perUserLimit', () => {
  beforeEach(() => increment.mockReset());

  it('counts per User for an hour and lets the requests up to the limit through', async () => {
    increment.mockResolvedValue(2);
    await expect(run()).resolves.toBeUndefined();
    expect(increment).toHaveBeenCalledWith('things:user-1', 3600);
  });

  it('answers 429 past the limit, naming it', async () => {
    increment.mockResolvedValue(3);
    await expect(run()).rejects.toMatchObject({
      status: 429,
      message: 'You can make at most 2 things an hour. Try again later.',
    });
  });
});

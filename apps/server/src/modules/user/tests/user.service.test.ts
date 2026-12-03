import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@server/modules/user/user.repository', () => ({
  userRepository: { findLastActiveAt: vi.fn(), setLastActiveAt: vi.fn() },
}));

import { userRepository } from '@server/modules/user/user.repository';
import { userService } from '@server/modules/user/user.service';

const repo = vi.mocked(userRepository);

describe('userService.touchLastActive', () => {
  beforeEach(() => vi.clearAllMocks());

  it('writes when the User was never active', async () => {
    repo.findLastActiveAt.mockResolvedValue(null);
    await userService.touchLastActive('u1');
    expect(repo.setLastActiveAt).toHaveBeenCalledWith('u1', expect.any(Date));
  });

  it('skips the write within the hour', async () => {
    repo.findLastActiveAt.mockResolvedValue(new Date(Date.now() - 60 * 1000));
    await userService.touchLastActive('u1');
    expect(repo.setLastActiveAt).not.toHaveBeenCalled();
  });

  it('writes once the last activity is over an hour old', async () => {
    repo.findLastActiveAt.mockResolvedValue(new Date(Date.now() - 2 * 60 * 60 * 1000));
    await userService.touchLastActive('u1');
    expect(repo.setLastActiveAt).toHaveBeenCalledOnce();
  });
});

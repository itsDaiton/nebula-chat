import { userRepository } from '@server/modules/user/user.repository';

// The Purge only needs day precision (ADR-0028), so activity is written at most once an hour.
const ACTIVITY_WRITE_INTERVAL_MS = 60 * 60 * 1000;

export const userService = {
  async touchLastActive(userId: string): Promise<void> {
    const now = new Date();
    const last = await userRepository.findLastActiveAt(userId);
    if (last && now.getTime() - last.getTime() < ACTIVITY_WRITE_INTERVAL_MS) return;
    await userRepository.setLastActiveAt(userId, now);
  },
};

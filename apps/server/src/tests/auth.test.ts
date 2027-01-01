import { createAuth } from '@nebula-chat/auth';
import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import { expect, it, vi } from 'vitest';

vi.mock('@nebula-chat/auth', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  createAuth: vi.fn(),
}));
vi.mock('@server/db', () => ({ db: {} }));
vi.mock('@server/redis', () => ({
  redis: { authStore: {}, pubsub: { publish: vi.fn(async () => 1) } },
}));

import { redis } from '@server/redis';

it('publishes the revoke for a User whose auth sessions better-auth revoked', async () => {
  await import('@server/auth.js');
  vi.mocked(createAuth).mock.calls[0]?.[0].onAuthSessionsRevoked('user-1');

  const [channel, message] = vi.mocked(redis.pubsub.publish).mock.calls[0] ?? [];
  expect(channel).toBe(liveChannel('user-1'));
  expect(parseLiveMessage(message ?? '')).toEqual({ kind: 'revoked' });
});

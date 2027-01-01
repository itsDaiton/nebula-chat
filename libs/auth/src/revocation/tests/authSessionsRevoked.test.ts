import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DbClient } from '@nebula-chat/db';
import type { Logger } from '@nebula-chat/otel';
import { createMemoryAuthStore } from '@nebula-chat/redis/testing';
import { createAuth } from '../../auth';

const SECRET = 'test-secret-that-is-long-enough-for-better-auth';
const USER_ID = 'user-1';
const TOKEN = 'session-token';

const logger = {
  child: () => logger,
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};
const onAuthSessionsRevoked = vi.fn();

let authStore: ReturnType<typeof createMemoryAuthStore>;

/** Posts to better-auth as a browser signed in as the User does, or with no cookie. */
const post = (path: string, { signedIn = true } = {}) => {
  // Auth sessions live in the store alone, so the database is never reached.
  const auth = createAuth({
    db: {} as DbClient,
    authStore,
    logger: logger as unknown as Logger,
    secret: SECRET,
    baseURL: 'http://localhost:3000',
    sendEmail: vi.fn(),
    onAuthSessionsRevoked,
  });
  const signature = createHmac('sha256', SECRET).update(TOKEN).digest('base64');
  const cookie = `better-auth.session_token=${encodeURIComponent(`${TOKEN}.${signature}`)}`;
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', ...(signedIn && { cookie }) },
    }),
  );
};

beforeEach(async () => {
  vi.clearAllMocks();
  authStore = createMemoryAuthStore();
  const createdAt = new Date();
  // better-auth's whole week, or reading it would also refresh it.
  const expiresAt = new Date(Date.now() + 7 * 24 * 3_600_000);
  const dates = { createdAt, updatedAt: createdAt };
  const session = { id: 's-1', token: TOKEN, userId: USER_ID, expiresAt, ...dates };
  const user = {
    id: USER_ID,
    name: 'Ada',
    email: 'ada@example.com',
    emailVerified: true,
    ...dates,
  };
  await authStore.set(TOKEN, JSON.stringify({ session, user }));
  await authStore.set(
    `active-sessions-${USER_ID}`,
    JSON.stringify([{ token: TOKEN, expiresAt: expiresAt.getTime() }]),
  );
});

describe('Sign out everywhere', () => {
  it('names the User once their auth sessions are revoked', async () => {
    let storedThen: unknown;
    onAuthSessionsRevoked.mockImplementationOnce(() => {
      storedThen = authStore.get(TOKEN);
    });

    expect((await post('/revoke-sessions')).status).toBe(200);

    expect(onAuthSessionsRevoked).toHaveBeenCalledExactlyOnceWith(USER_ID);
    await expect(storedThen).resolves.toBeNull();
  });

  it('names nobody when the caller has no auth session', async () => {
    expect((await post('/revoke-sessions', { signedIn: false })).status).toBe(401);

    expect(onAuthSessionsRevoked).not.toHaveBeenCalled();
  });

  it('names nobody when the revoke failed', async () => {
    authStore.set = vi.fn().mockRejectedValue(new Error('redis down'));

    expect((await post('/revoke-sessions')).status).toBe(500);

    expect(onAuthSessionsRevoked).not.toHaveBeenCalled();
  });

  it('names nobody on a plain sign-out, which ends one auth session', async () => {
    expect((await post('/sign-out')).status).toBe(200);

    expect(onAuthSessionsRevoked).not.toHaveBeenCalled();
  });
});

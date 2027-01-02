import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionBootstrapOptions } from '@/modules/auth/utils/session/bootstrap';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { aSession } from '@/test/auth';
import { server } from '@/test/msw';
import { createTestQueryClient } from '@/test/render';

const SECOND = 1_000;
const realTimeout = globalThis.setTimeout;

/** Steps the clock with real pauses in between, since a mocked response needs real time to arrive. */
const pass = async (seconds: number) => {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1) {
    await vi.advanceTimersByTimeAsync(SECOND);
    await new Promise((resolve) => realTimeout(resolve, 0));
  }
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sessionBootstrapOptions', () => {
  it('outlasts a wake-up of a minute and a half in which nothing answers', async () => {
    const wakesAt = Date.now() + 90 * SECOND;
    server.use(
      http.get(API_ROUTE.authSession, () =>
        Date.now() < wakesAt ? HttpResponse.error() : HttpResponse.json(aSession()),
      ),
    );

    const session = createTestQueryClient().fetchQuery(sessionBootstrapOptions);
    await pass(95);

    await expect(session).resolves.toBeNull();
  });

  it('gives up after one more try when the API itself answers with an error', async () => {
    let reads = 0;
    server.use(mockApiError('get', API_ROUTE.authSession, 500));
    server.events.on('request:start', () => {
      reads += 1;
    });

    const session = createTestQueryClient().fetchQuery(sessionBootstrapOptions);
    const failure = expect(session).rejects.toThrow(resources.auth.chatSessionFailed);
    await pass(3);

    await failure;
    expect(reads).toBe(2);
    server.events.removeAllListeners();
  });
});

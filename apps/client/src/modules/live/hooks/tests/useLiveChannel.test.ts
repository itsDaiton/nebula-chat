import type { QueryKey } from '@tanstack/react-query';
import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetSessionQueryKey,
  getListSessionsInfiniteQueryKey,
  getListSessionsQueryKey,
} from '@/libs/api/generated/sessions/sessions';
import { getListOwnKeysQueryKey } from '@/libs/api/generated/own-keys/own-keys';
import { getGetRunQueryKey } from '@/libs/api/generated/runs/runs';
import { getListMessagesQueryKey } from '@/libs/api/generated/messages/messages';
import { useLiveChannel } from '@/modules/live/hooks/useLiveChannel';
import { stubWebSocket } from '@/test/webSocket';
import { aSession, holdSession, mockGetSession, refreshSession } from '@/test/auth';
import { server as api } from '@/test/msw';
import { createTestQueryClient, renderHookWithQueryClient } from '@/test/render';
import { aRun } from '@/test/runs';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_SESSION_ID = '22222222-2222-4222-8222-222222222222';

const KEYS = {
  list: getListSessionsQueryKey({ limit: 10 }),
  infiniteList: getListSessionsInfiniteQueryKey({ limit: 10 }),
  session: getGetSessionQueryKey(SESSION_ID),
  otherSession: getGetSessionQueryKey(OTHER_SESSION_ID),
  ownKeys: getListOwnKeysQueryKey(),
  messages: getListMessagesQueryKey({ sessionId: SESSION_ID }),
  otherMessages: getListMessagesQueryKey({ sessionId: OTHER_SESSION_ID }),
  openRun: getGetRunQueryKey('open'),
  endedRun: getGetRunQueryKey('ended'),
};

let live: ReturnType<typeof stubWebSocket>;

const renderLiveChannel = () => {
  const queryClient = createTestQueryClient();
  for (const key of Object.values<QueryKey>(KEYS)) queryClient.setQueryData(key, {});
  queryClient.setQueryData(KEYS.endedRun, aRun());
  const stale = () =>
    Object.entries(KEYS)
      .filter(([, key]) => queryClient.getQueryState(key)?.isInvalidated)
      .map(([name]) => name);
  return {
    ...renderHookWithQueryClient(() => useLiveChannel(queryClient), { queryClient }),
    stale,
  };
};

beforeEach(async () => {
  await holdSession({});
  live = stubWebSocket();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useLiveChannel', () => {
  it('refreshes the Session lists and the Session an event names', () => {
    const { stale } = renderLiveChannel();
    live.latest().open();
    expect(stale()).toEqual([]);

    live.latest().receive(JSON.stringify({ type: 'session.changed', sessionId: SESSION_ID }));

    expect(stale()).toEqual(['list', 'infiniteList', 'session']);
  });

  it('refreshes the Session, its Messages, the lists and any open Run when a reply starts or ends', () => {
    const { stale } = renderLiveChannel();
    live.latest().open();

    live.latest().receive(JSON.stringify({ type: 'reply.changed', sessionId: SESSION_ID }));

    expect(stale()).toEqual(['list', 'infiniteList', 'session', 'messages', 'openRun']);
  });

  it('refreshes the Own keys on their event', () => {
    const { stale } = renderLiveChannel();
    live.latest().open();

    live.latest().receive(JSON.stringify({ type: 'ownKey.changed' }));

    expect(stale()).toEqual(['ownKeys']);
  });

  it('refreshes everything it keeps fresh when the channel reopens', () => {
    const { stale } = renderLiveChannel();
    live.latest().open();

    live.latest().drop(4000);
    live.latest().open();

    expect(stale()).toEqual(Object.keys(KEYS).filter((name) => name !== 'endedRun'));
  });

  it('changes nothing on a message it cannot read', () => {
    const { stale } = renderLiveChannel();
    live.latest().open();

    live.latest().receive(JSON.stringify({ type: 'session.changed' }));

    expect(stale()).toEqual([]);
  });

  it('keeps one socket across renders and closes it with 1000 on unmount', () => {
    const { rerender, unmount } = renderLiveChannel();
    rerender();
    expect(live.sockets).toHaveLength(1);

    unmount();

    expect(live.latest().closedWith).toBe(1000);
  });

  it('opens a new channel after a revoke once the same User signs in again', async () => {
    renderLiveChannel();
    live.latest().open();
    live.latest().drop(4401);
    const { session, user } = aSession();
    api.use(mockGetSession({ user, session: { ...session, id: 'session-2' } }));

    refreshSession();

    await waitFor(() => expect(live.sockets).toHaveLength(2));
  });

  it('closes the socket with 1000 once the auth session ends', async () => {
    renderLiveChannel();
    api.use(mockGetSession(null));

    refreshSession();

    await waitFor(() => expect(live.latest().closedWith).toBe(1000));
    expect(live.sockets).toHaveLength(1);
  });
});

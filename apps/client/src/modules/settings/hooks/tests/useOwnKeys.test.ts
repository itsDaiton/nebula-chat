import { waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { OwnKeyStatus } from '@/libs/api/generated/model/ownKeyStatus';
import { getListOwnKeysMockHandler } from '@/libs/api/generated/own-keys/own-keys.msw';
import { useLiveChannel } from '@/modules/live/hooks/useLiveChannel';
import { useOwnKeys } from '@/modules/settings/hooks/useOwnKeys';
import { holdSession } from '@/test/auth';
import { server } from '@/test/msw';
import { createTestQueryClient, renderHookWithQueryClient } from '@/test/render';
import { stubWebSocket } from '@/test/webSocket';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('learns that a pending key was checked from the Live channel, never by polling', async () => {
  await holdSession({});
  const live = stubWebSocket();
  let status: OwnKeyStatus = 'pending';
  let requests = 0;
  server.use(
    getListOwnKeysMockHandler(() => {
      requests += 1;
      const updatedAt = '2026-11-23T10:00:00.000Z';
      return { enabled: true, keys: [{ provider: 'openai', lastFour: '1234', status, updatedAt }] };
    }),
  );
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const queryClient = createTestQueryClient();
  const { result } = renderHookWithQueryClient(
    () => {
      useLiveChannel(queryClient);
      return useOwnKeys().data?.keys[0]?.status;
    },
    { queryClient },
  );
  await waitFor(() => expect(result.current).toBe('pending'));
  live.latest().open();
  status = 'valid';

  await vi.advanceTimersByTimeAsync(10_000);
  expect(requests).toBe(1);

  live.latest().receive(JSON.stringify({ type: 'ownKey.changed' }));
  await waitFor(() => expect(result.current).toBe('valid'));
});

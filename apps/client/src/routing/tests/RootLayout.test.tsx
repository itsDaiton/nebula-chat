import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubWebSocket } from '@/test/webSocket';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { holdSession, mockAnonymousSignIn, mockGetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RootLayout', () => {
  it('holds one Live channel for the tab while a User is signed in', async () => {
    await holdSession({});
    const { sockets } = stubWebSocket();

    await renderRoute('/auth');

    await waitFor(() => expect(sockets).toHaveLength(1));
    expect(await screen.findByRole('main')).toBeInTheDocument();
    expect(sockets).toHaveLength(1);
  });

  it('closes the signed-out User’s channel without waiting for the next Guest', async () => {
    await holdSession({ isAnonymous: false });
    const { sockets } = stubWebSocket();
    const { queryClient } = await renderRoute('/auth');
    await waitFor(() => expect(sockets).toHaveLength(1));

    server.use(
      mockGetSession(null),
      mockAnonymousSignIn(() => new Promise(() => undefined)),
    );
    // What `useAfterSignOut` does once the server has ended the auth session.
    void queryClient.invalidateQueries({ queryKey: authQueryKeys.sessionBootstrap });

    await waitFor(() => expect(sockets[0]?.closedWith).toBe(1000));
    expect(sockets).toHaveLength(1);
  });
});

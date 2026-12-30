import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubWebSocket } from '@/modules/live/tests/fakeWebSocket';
import { holdSession } from '@/test/auth';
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
});

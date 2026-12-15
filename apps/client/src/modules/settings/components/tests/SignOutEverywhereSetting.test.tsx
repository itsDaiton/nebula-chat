import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession, mockRevokeSessions, mockSignOut } from '@/test/auth';
import { server } from '@/test/msw';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHAT_PAGE,
  renderPage,
  setUpSettingsTests,
} from '@/modules/settings/components/tests/settingsPage';

setUpSettingsTests();

describe('SignOutEverywhereSetting', () => {
  beforeEach(async () => {
    await holdSession({ isAnonymous: false });
  });

  it('logs out of every device, this one included, and returns to the chat', async () => {
    const calls: string[] = [];
    server.use(
      mockRevokeSessions(() => {
        calls.push('revoke-sessions');
      }),
      mockSignOut(() => {
        calls.push('sign-out');
      }),
    );
    await renderPage('security');

    await userEvent.click(
      screen.getByRole('button', { name: resources.settings.security.signOutEverywhere.action }),
    );

    expect(await screen.findByRole('textbox', { name: CHAT_PAGE })).toBeInTheDocument();
    expect(calls).toEqual(['revoke-sessions', 'sign-out']);
  });

  it('finishes signing out when the sessions were already revoked by an earlier try', async () => {
    server.use(mockApiError('post', API_ROUTE.authRevokeSessions, 401), mockSignOut());
    await renderPage('security');

    await userEvent.click(
      screen.getByRole('button', { name: resources.settings.security.signOutEverywhere.action }),
    );

    expect(await screen.findByRole('textbox', { name: CHAT_PAGE })).toBeInTheDocument();
  });

  it('stays put, signed in, when revoking fails for another reason', async () => {
    let signOuts = 0;
    server.use(
      mockApiError('post', API_ROUTE.authRevokeSessions, 500),
      mockSignOut(() => {
        signOuts += 1;
      }),
    );
    await renderPage('security');

    await userEvent.click(
      screen.getByRole('button', { name: resources.settings.security.signOutEverywhere.action }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: resources.settings.security.signOutEverywhere.action,
        }),
      ).toBeEnabled(),
    );
    expect(signOuts).toBe(0);
    expect(screen.queryByText(CHAT_PAGE)).not.toBeInTheDocument();
  });
});

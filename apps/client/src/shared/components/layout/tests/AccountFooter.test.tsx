import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { aSession, mockGetSession, resetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { describe, expect, it } from 'vitest';
import { panel, renderPanel, setUpLeftPanelTests } from '@/test/leftPanel';

setUpLeftPanelTests();

describe('the account footer', () => {
  it('shows a Registered user with their name and status', async () => {
    await renderPanel();

    const footer = await screen.findByRole('button', { name: resources.userMenu.label });
    expect(footer).toHaveTextContent('Ada');
    expect(footer).toHaveTextContent(resources.account.registered);
  });

  it('shows an Admin with the two-factor badge', async () => {
    await renderPanel('/', aSession({ isAnonymous: false, role: 'admin', twoFactorEnabled: true }));

    const footer = await screen.findByRole('button', { name: resources.userMenu.label });
    await waitFor(() => expect(footer).toHaveTextContent(resources.account.admin));
    expect(footer).toHaveTextContent(resources.account.twoFactor);
  });

  it('offers a Guest Sign in and Sign up instead of a menu', async () => {
    await renderPanel('/', aSession());

    expect(await screen.findByRole('link', { name: resources.auth.actions.signIn })).toBeVisible();
    expect(panel().getByRole('link', { name: resources.account.signUp })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: resources.userMenu.label }),
    ).not.toBeInTheDocument();
  });

  it('offers a retry while no session can be had, then the account area once one can', async () => {
    resetSession();
    server.use(mockApiError('get', API_ROUTE.authSession, 500));
    await renderRoute('/', { seedSession: false });

    expect(await screen.findByText(resources.account.unavailable)).toBeVisible();

    server.use(mockGetSession(aSession()));
    const retries = panel().getAllByRole('button', { name: resources.common.retry });
    await userEvent.click(retries.at(-1)!);

    expect(await screen.findByRole('link', { name: resources.auth.actions.signIn })).toBeVisible();
    expect(screen.queryByText(resources.account.unavailable)).not.toBeInTheDocument();
    // What failed for want of a session is loaded without being asked for again.
    expect(await panel().findByText('Run events in the SSE parser')).toBeVisible();
  });

  it('lists the name, email, Settings and Sign out in the menu', async () => {
    await renderPanel();

    await userEvent.click(await screen.findByRole('button', { name: resources.userMenu.label }));

    expect(
      await screen.findByRole('menuitem', { name: resources.userMenu.settings }),
    ).toBeVisible();
    const menu = within(screen.getByRole('menu'));
    expect(menu.getByText('Ada')).toBeVisible();
    expect(menu.getByText('ada@example.com')).toBeVisible();
    expect(screen.getByRole('menuitem', { name: resources.auth.actions.signOut })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: /^Admin/ })).not.toBeInTheDocument();
  });

  it('offers an Admin the way into the dashboard', async () => {
    await renderPanel('/', aSession({ isAnonymous: false, role: 'admin', twoFactorEnabled: true }));

    await userEvent.click(await screen.findByRole('button', { name: resources.userMenu.label }));

    expect(await screen.findByRole('menuitem', { name: /^Admin/ })).toBeVisible();
  });
});

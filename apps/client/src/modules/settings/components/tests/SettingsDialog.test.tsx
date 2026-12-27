import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { aSession, holdSession, mockListAccounts } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { describe, expect, it, vi } from 'vitest';
import { renderPage, setUpSettingsTests } from '@/modules/settings/components/tests/settingsPage';

vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'light', toggleThemeMode: vi.fn() }),
}));

setUpSettingsTests();

describe('SettingsDialog', () => {
  describe('opened before the session resolves', () => {
    it('waits for the session, then focuses the current section', async () => {
      let release = () => {};
      const resolved = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http.get(API_ROUTE.authSession, async () => {
          await resolved;
          return HttpResponse.json(aSession({ isAnonymous: false }));
        }),
      );

      await renderPage('profile');

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      release();
      const dialog = await screen.findByRole('dialog');
      await waitFor(() =>
        expect(
          within(dialog).getByRole('button', { name: resources.settings.sections.profile }),
        ).toHaveFocus(),
      );
    });
  });
});

describe('Settings dialog', () => {
  it('redirects /settings to / with the dialog open', async () => {
    await holdSession({ isAnonymous: false });

    const { router } = await renderRoute('/settings');

    expect(router.state.location.pathname).toBe('/');
    expect(
      await screen.findByRole('dialog', { name: resources.settings.title }),
    ).toBeInTheDocument();
  });

  it('opens a bare request on Profile, not the section last shown', async () => {
    await holdSession({ isAnonymous: false });
    useSettingsDialogStore.setState({ isOpen: false, section: 'security' });
    useSettingsDialogStore.getState().openSettings();

    await renderRoute('/');

    expect(
      await screen.findByRole('button', { name: resources.settings.sections.profile }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('opens /settings on the section named in ?section', async () => {
    await holdSession({ isAnonymous: false });

    await renderRoute('/settings?section=security');

    expect(
      await screen.findByRole('button', { name: resources.settings.sections.security }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('opens /settings on every section the dialog lists, own keys included', async () => {
    await holdSession({ isAnonymous: false });

    await renderRoute('/settings?section=keys');

    expect(
      await screen.findByRole('button', { name: resources.settings.sections.keys }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('searches the settings and jumps to the section that holds the match', async () => {
    await holdSession({ isAnonymous: false });
    await renderPage('profile');

    await userEvent.type(
      await screen.findByRole('searchbox', { name: resources.settings.search.label }),
      'backup',
    );
    await userEvent.click(
      screen.getByRole('button', { name: new RegExp(resources.settings.security.twoFactor.label) }),
    );

    expect(
      screen.getByRole('button', { name: resources.settings.sections.security }),
    ).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('brings the open section into view, however it was opened', async () => {
    await holdSession({ isAnonymous: false });
    const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await renderPage('appearance');
    const section = (name: string) => screen.findByRole('button', { name });

    const opened = await section(resources.settings.sections.appearance);
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(opened);

    await userEvent.type(screen.getByRole('searchbox'), 'account id{Enter}');

    const found = await section(resources.settings.sections.account);
    expect(found).toHaveAttribute('aria-current', 'page');
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(found);
  });

  it('has read what the other sections show before one is opened', async () => {
    await holdSession({ isAnonymous: false });
    server.use(mockListAccounts(['github']));
    const { queryClient } = await renderPage('profile');
    await screen.findByRole('dialog');
    await waitFor(() => expect(queryClient.getQueryData(authQueryKeys.accounts)).toBeDefined());

    await userEvent.click(
      screen.getByRole('button', { name: resources.settings.sections.security }),
    );

    // At once, with no Password row that a late answer would take away.
    expect(screen.getByText(resources.settings.security.twoFactor.label)).toBeInTheDocument();
    expect(screen.queryByText(resources.settings.changePassword.title)).not.toBeInTheDocument();
  });

  it('says so when nothing matches', async () => {
    await holdSession({ isAnonymous: false });
    await renderPage('profile');

    await userEvent.type(
      await screen.findByRole('searchbox', { name: resources.settings.search.label }),
      'zzzz',
    );

    expect(screen.getByText(resources.settings.search.empty)).toBeInTheDocument();
  });

  it('opens on the requested section and marks it current', async () => {
    await holdSession({ isAnonymous: false });
    useSettingsDialogStore.getState().openSettings('account');

    await renderRoute('/');

    expect(
      await screen.findByRole('button', { name: resources.settings.sections.account }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByText(resources.settings.account.deleteAccount.description),
    ).toBeInTheDocument();
  });

  it('switches sections from the list', async () => {
    await holdSession({ isAnonymous: false });
    useSettingsDialogStore.getState().openSettings('profile');
    await renderRoute('/');

    await userEvent.click(
      await screen.findByRole('button', { name: resources.settings.sections.appearance }),
    );

    expect(
      screen.getByRole('group', { name: resources.settings.appearance.theme.label }),
    ).toBeInTheDocument();
  });

  it('closes on Escape and on the close button', async () => {
    await holdSession({ isAnonymous: false });
    useSettingsDialogStore.getState().openSettings();
    await renderRoute('/');
    await screen.findByRole('dialog');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    useSettingsDialogStore.getState().openSettings();
    await userEvent.click(await screen.findByRole('button', { name: resources.ui.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { holdSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const { deleteAccount } = resources.settings.account;

const openDialog = async () => {
  useSettingsDialogStore.setState({ isOpen: true, section: 'account' });
  await renderRoute('/');
  await userEvent.click(await screen.findByRole('button', { name: deleteAccount.action }));
};

beforeEach(async () => {
  await holdSession({ isAnonymous: false, emailVerified: true });
});

describe('DeleteAccountForm', () => {
  it('shows a named skeleton while it checks how the user signs in, then the form', async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(API_ROUTE.authListAccounts, async () => {
        await held;
        return HttpResponse.json([]);
      }),
    );

    await openDialog();

    expect(await screen.findByRole('status', { name: deleteAccount.loading })).toBeInTheDocument();
    release();
    expect(await screen.findByRole('button', { name: deleteAccount.confirm })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: deleteAccount.loading })).not.toBeInTheDocument();
  });
});

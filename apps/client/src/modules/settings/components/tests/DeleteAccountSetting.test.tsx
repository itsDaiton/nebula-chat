import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { toast as sonner } from 'sonner';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession, mockDeleteUser, mockListAccounts } from '@/test/auth';
import { server } from '@/test/msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHAT_PAGE,
  account,
  renderPage,
  setUpSettingsTests,
} from '@/modules/settings/components/tests/settingsPage';

setUpSettingsTests();

describe('DeleteAccountSetting', () => {
  beforeEach(async () => {
    await holdSession({ isAnonymous: false });
  });

  describe('deleting it', () => {
    const openDeleteDialog = async () => {
      await userEvent.click(screen.getByRole('button', { name: account.deleteAccount.action }));
      return screen.findByRole('alertdialog', { name: account.deleteAccount.dialogTitle });
    };
    const confirmDelete = (dialog: HTMLElement) =>
      userEvent.click(within(dialog).getByRole('button', { name: account.deleteAccount.confirm }));

    it('asks for the password, deletes the account and returns to the chat', async () => {
      const toast = vi.spyOn(sonner, 'success');
      let body: unknown;
      server.use(
        mockListAccounts(['credential']),
        mockDeleteUser(async (request) => {
          body = await request.clone().json();
        }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      expect(within(dialog).getByText(account.deleteAccount.warning)).toBeInTheDocument();
      await userEvent.type(
        await within(dialog).findByLabelText(account.deleteAccount.passwordHint),
        'my-passphrase',
      );
      await confirmDelete(dialog);

      expect(await screen.findByRole('textbox', { name: CHAT_PAGE })).toBeInTheDocument();
      expect(body).toEqual({ password: 'my-passphrase' });
      expect(toast).toHaveBeenCalledWith(account.deleteAccount.done);
    });

    it('shows no error once the deleted account has no session left', async () => {
      const toast = vi.spyOn(sonner, 'success');
      const state = { deleted: false };
      server.use(
        // As the server does: once the user is gone, every authenticated call is a 401.
        http.get(API_ROUTE.authListAccounts, () =>
          state.deleted
            ? HttpResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 })
            : HttpResponse.json([]),
        ),
        mockDeleteUser(() => {
          state.deleted = true;
        }),
      );
      await renderPage('account');

      await confirmDelete(await openDeleteDialog());

      expect(await screen.findByRole('textbox', { name: CHAT_PAGE })).toBeInTheDocument();
      // Give a stray refetch the time to land.
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(toast).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }));
    });

    it('requires the password before sending anything', async () => {
      let requests = 0;
      server.use(
        mockListAccounts(['credential']),
        mockDeleteUser(() => {
          requests += 1;
        }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await within(dialog).findByLabelText(account.deleteAccount.passwordHint);
      await confirmDelete(dialog);

      await waitFor(() =>
        expect(
          within(dialog).getByLabelText(account.deleteAccount.passwordHint),
        ).toHaveAccessibleErrorMessage(resources.auth.validation.passwordRequired),
      );
      expect(requests).toBe(0);
    });

    it('shows a wrong password under the field and keeps the account', async () => {
      server.use(
        mockListAccounts(['credential']),
        mockApiError('post', API_ROUTE.authDeleteUser, 400, { code: 'INVALID_PASSWORD' }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await userEvent.type(
        await within(dialog).findByLabelText(account.deleteAccount.passwordHint),
        'wrong-one',
      );
      await confirmDelete(dialog);

      await waitFor(() =>
        expect(
          within(dialog).getByLabelText(account.deleteAccount.passwordHint),
        ).toHaveAccessibleErrorMessage(resources.auth.errors.currentPasswordInvalid),
      );
      expect(screen.queryByText(CHAT_PAGE)).not.toBeInTheDocument();
    });

    it('lets a user without a password confirm with their recent sign-in', async () => {
      let body: unknown;
      server.use(
        mockListAccounts(['google']),
        mockDeleteUser(async (request) => {
          body = await request.clone().json();
        }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await within(dialog).findByText(account.deleteAccount.noPasswordHint);
      expect(
        within(dialog).queryByLabelText(account.deleteAccount.passwordHint),
      ).not.toBeInTheDocument();
      await confirmDelete(dialog);

      expect(await screen.findByRole('textbox', { name: CHAT_PAGE })).toBeInTheDocument();
      expect(body).toEqual({});
    });

    it('asks a user without a password to sign in again once that sign-in is old', async () => {
      server.use(
        mockListAccounts(['github']),
        mockApiError('post', API_ROUTE.authDeleteUser, 400, { code: 'SESSION_EXPIRED' }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await within(dialog).findByText(account.deleteAccount.noPasswordHint);
      await confirmDelete(dialog);

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        resources.auth.errors.sessionExpired,
      );
    });

    it('explains a password sent for an account that has none', async () => {
      server.use(
        mockApiError('get', API_ROUTE.authListAccounts, 500),
        mockApiError('post', API_ROUTE.authDeleteUser, 400, {
          code: 'CREDENTIAL_ACCOUNT_NOT_FOUND',
        }),
      );
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await userEvent.type(
        await within(dialog).findByLabelText(account.deleteAccount.passwordHint),
        'anything',
      );
      await confirmDelete(dialog);

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        resources.auth.errors.noPassword,
      );
    });

    it('keeps the account when the user cancels', async () => {
      server.use(mockListAccounts(['credential']));
      await renderPage('account');

      const dialog = await openDeleteDialog();
      await userEvent.click(
        within(dialog).getByRole('button', { name: account.deleteAccount.cancel }),
      );

      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    });

    it('stays open when the user clicks outside it, and closes on Escape', async () => {
      server.use(mockListAccounts(['credential']));
      await renderPage('account');

      const dialog = await openDeleteDialog();
      // The open dialog makes the page behind it inert, the way a backdrop click reaches it.
      const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
      // A dialog listens for outside clicks only a frame after it opens.
      await new Promise((resolve) => setTimeout(resolve, 50));
      await user.click(document.body);
      expect(dialog).toBeVisible();

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(screen.getByRole('dialog', { name: resources.settings.title })).toBeInTheDocument();
    });
  });
});

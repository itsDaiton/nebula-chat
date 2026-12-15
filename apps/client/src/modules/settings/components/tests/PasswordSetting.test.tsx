import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast as sonner } from 'sonner';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession, mockChangePassword, mockListAccounts } from '@/test/auth';
import { server } from '@/test/msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_PAGE,
  fields,
  changePassword,
  renderPage,
  setUpSettingsTests,
} from '@/modules/settings/components/tests/settingsPage';

// A masked password input has no ARIA role, so it is found by its label.
const currentPasswordField = () => screen.getByLabelText(fields.currentPassword);
const newPasswordField = () => screen.getByLabelText(fields.newPassword);
const confirmPasswordField = () => screen.getByLabelText(fields.confirmNewPassword);

const fillForm = async ({
  current = 'old-passphrase',
  next = 'a-new-long-passphrase',
  confirmation = next,
}: { current?: string; next?: string; confirmation?: string } = {}) => {
  await userEvent.type(currentPasswordField(), current);
  await userEvent.type(newPasswordField(), next);
  await userEvent.type(confirmPasswordField(), confirmation);
};

const openPasswordForm = () =>
  userEvent.click(screen.getByRole('button', { name: changePassword.open }));
const submit = () => userEvent.click(screen.getByRole('button', { name: changePassword.submit }));

/** Counts the change-password requests that reach the server. */
const countRequests = () => {
  const counter = { requests: 0 };
  server.use(
    mockChangePassword(() => {
      counter.requests += 1;
    }),
  );
  return counter;
};

setUpSettingsTests();

describe('PasswordSetting', () => {
  beforeEach(async () => {
    await holdSession({ isAnonymous: false });
  });

  it('keeps the form folded away until the user asks to change their password', async () => {
    await renderPage('security');

    expect(screen.queryByLabelText(fields.currentPassword)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: changePassword.open })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await openPasswordForm();

    expect(screen.getByRole('form', { name: changePassword.open })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: changePassword.cancel }));
    expect(screen.queryByLabelText(fields.currentPassword)).not.toBeInTheDocument();
  });

  describe('last changed', () => {
    const ago = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    it('shows how long ago the password was last changed', async () => {
      server.use(mockListAccounts(['credential'], () => ago(95)));
      await renderPage('security');

      expect(
        await screen.findByText(changePassword.changedAgo('3 months ago')),
      ).toBeInTheDocument();
      expect(screen.queryByText(changePassword.description)).not.toBeInTheDocument();
    });

    it('falls back to the description while the accounts are not known', async () => {
      server.use(mockApiError('get', API_ROUTE.authListAccounts, 500));
      await renderPage('security');

      expect(await screen.findByText(changePassword.description)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: changePassword.open })).toBeInTheDocument();
    });

    it('hides the row for a user who signs in only with Google or GitHub', async () => {
      server.use(mockListAccounts(['google', 'github']));
      await renderPage('security');

      await screen.findByText(resources.settings.security.twoFactor.label);
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: changePassword.open })).not.toBeInTheDocument(),
      );
      expect(screen.queryByText(changePassword.description)).not.toBeInTheDocument();
    });

    it('updates the line without a reload once the password is changed', async () => {
      let changedAt = ago(95);
      server.use(
        mockListAccounts(['credential'], () => changedAt),
        mockChangePassword(() => {
          changedAt = new Date().toISOString();
        }),
      );
      await renderPage('security');
      await screen.findByText(changePassword.changedAgo('3 months ago'));
      await openPasswordForm();

      await fillForm();
      await submit();

      expect(await screen.findByText(changePassword.changedAgo('just now'))).toBeInTheDocument();
    });
  });

  it('asks for the current password and the new one twice', async () => {
    await renderPage('security');
    await openPasswordForm();

    expect(currentPasswordField()).toHaveAttribute('autocomplete', 'current-password');
    expect(newPasswordField()).toHaveAttribute('autocomplete', 'new-password');
    expect(confirmPasswordField()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('changes the password, signing out other devices, and folds the form away', async () => {
    const toast = vi.spyOn(sonner, 'success');
    let body: unknown;
    server.use(
      mockChangePassword(async (request) => {
        body = await request.clone().json();
      }),
    );
    await renderPage('security');
    await openPasswordForm();

    await fillForm();
    await submit();

    await waitFor(() => expect(toast).toHaveBeenCalledWith(changePassword.done));
    expect(body).toEqual({
      currentPassword: 'old-passphrase',
      newPassword: 'a-new-long-passphrase',
      revokeOtherSessions: true,
    });
    await waitFor(() =>
      expect(screen.queryByLabelText(fields.currentPassword)).not.toBeInTheDocument(),
    );
    // The page's only status region is the search's, and it has nothing to say: no in-place
    // success panel (the toast is the app's toaster, outside the page).
    expect(screen.queryByText(AUTH_PAGE)).not.toBeInTheDocument();

    // Opened again, the form doesn't bring back the passwords it sent.
    await openPasswordForm();
    expect(currentPasswordField()).toHaveValue('');
    expect(newPasswordField()).toHaveValue('');
    expect(confirmPasswordField()).toHaveValue('');
  });

  it('shows a wrong current password under its field', async () => {
    server.use(
      mockApiError('post', API_ROUTE.authChangePassword, 400, {
        code: 'INVALID_PASSWORD',
        message: 'Invalid password',
      }),
    );
    await renderPage('security');
    await openPasswordForm();

    await fillForm();
    await submit();

    await waitFor(() =>
      expect(currentPasswordField()).toHaveAccessibleErrorMessage(
        resources.auth.errors.currentPasswordInvalid,
      ),
    );
    expect(newPasswordField()).not.toBeInvalid();
  });

  it.each([
    ['PASSWORD_REUSED', resources.auth.errors.passwordReused],
    ['PASSWORD_COMPROMISED', resources.auth.errors.passwordCompromised],
    ['PASSWORD_TOO_SHORT', resources.auth.validation.passwordTooShort],
    ['PASSWORD_TOO_LONG', resources.auth.validation.passwordTooLong],
  ])('shows %s under the new-password field', async (code, message) => {
    server.use(mockApiError('post', API_ROUTE.authChangePassword, 400, { code }));
    await renderPage('security');
    await openPasswordForm();

    await fillForm();
    await submit();

    await waitFor(() => expect(newPasswordField()).toHaveAccessibleErrorMessage(message));
  });

  it('says when there have been too many attempts', async () => {
    server.use(mockApiError('post', API_ROUTE.authChangePassword, 429));
    await renderPage('security');
    await openPasswordForm();

    await fillForm();
    await submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      resources.auth.errors.tooManyRequests,
    );
  });

  it('falls back to a generic alert for an unrecognised error', async () => {
    server.use(mockApiError('post', API_ROUTE.authChangePassword, 500, { code: 'SOMETHING_NEW' }));
    await renderPage('security');
    await openPasswordForm();

    await fillForm();
    await submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(resources.auth.errors.unknown);
  });

  it('sends nothing while the confirmation does not match', async () => {
    const counter = countRequests();
    await renderPage('security');
    await openPasswordForm();

    await fillForm({ confirmation: 'a-new-long-passphrasE' });
    await submit();

    await waitFor(() =>
      expect(confirmPasswordField()).toHaveAccessibleErrorMessage(
        resources.auth.validation.passwordMismatch,
      ),
    );
    expect(counter.requests).toBe(0);
  });

  it('sends nothing when the new password is the current one', async () => {
    const counter = countRequests();
    await renderPage('security');
    await openPasswordForm();

    await fillForm({ current: 'old-passphrase', next: 'old-passphrase' });
    await submit();

    await waitFor(() =>
      expect(newPasswordField()).toHaveAccessibleErrorMessage(resources.auth.errors.passwordReused),
    );
    expect(counter.requests).toBe(0);
  });

  it('requires the current password and a long enough new one', async () => {
    const counter = countRequests();
    await renderPage('security');
    await openPasswordForm();

    await userEvent.type(newPasswordField(), 'short');
    await submit();

    await waitFor(() =>
      expect(currentPasswordField()).toHaveAccessibleErrorMessage(
        resources.auth.validation.passwordRequired,
      ),
    );
    expect(newPasswordField()).toHaveAccessibleErrorMessage(
      resources.auth.validation.passwordTooShort,
    );
    expect(counter.requests).toBe(0);
  });

  it('refuses a new password longer than 128 characters without sending it', async () => {
    const counter = countRequests();
    await renderPage('security');
    await openPasswordForm();

    await fillForm({ next: 'a'.repeat(129) });
    await submit();

    await waitFor(() =>
      expect(newPasswordField()).toHaveAccessibleErrorMessage(
        resources.auth.validation.passwordTooLong,
      ),
    );
    expect(counter.requests).toBe(0);
  });

  it('reveals only the password field whose toggle is clicked', async () => {
    await renderPage('security');
    await openPasswordForm();

    const [, newPasswordToggle] = screen.getAllByRole('button', {
      name: resources.passwordInput.showPassword,
    });
    await userEvent.click(newPasswordToggle!);

    expect(newPasswordField()).toHaveAttribute('type', 'text');
    expect(currentPasswordField()).toHaveAttribute('type', 'password');
    expect(confirmPasswordField()).toHaveAttribute('type', 'password');
  });
});

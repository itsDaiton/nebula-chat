import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast as sonner } from 'sonner';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession, mockUpdateUser } from '@/test/auth';
import { server } from '@/test/msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  profile,
  renderPage,
  setUpSettingsTests,
} from '@/modules/settings/components/tests/settingsPage';

const nameField = () => screen.getByRole('textbox', { name: profile.name.label });
const saveName = () => userEvent.click(screen.getByRole('button', { name: profile.name.save }));

setUpSettingsTests();

describe('ProfileNameForm', () => {
  beforeEach(async () => {
    await holdSession({ isAnonymous: false });
  });

  it("shows the user's name, with Save idle until it changes", async () => {
    await renderPage('profile');

    expect(nameField()).toHaveValue('Ada');
    expect(screen.getByRole('button', { name: profile.name.save })).toBeDisabled();

    await userEvent.type(nameField(), ' Lovelace');

    expect(screen.getByRole('button', { name: profile.name.save })).toBeEnabled();
  });

  it('saves the new name and confirms it', async () => {
    const toast = vi.spyOn(sonner, 'success');
    let body: unknown;
    server.use(
      mockUpdateUser(async (request) => {
        body = await request.clone().json();
      }),
    );
    await renderPage('profile');

    await userEvent.clear(nameField());
    await userEvent.type(nameField(), '  Ada Lovelace ');
    await saveName();

    await waitFor(() => expect(toast).toHaveBeenCalledWith(profile.name.saved));
    expect(body).toEqual({ name: 'Ada Lovelace' });
    expect(nameField()).toHaveValue('Ada Lovelace');
    expect(screen.getByRole('button', { name: profile.name.save })).toBeDisabled();
  });

  it('refuses an empty name without sending it', async () => {
    let requests = 0;
    server.use(
      mockUpdateUser(() => {
        requests += 1;
      }),
    );
    await renderPage('profile');

    await userEvent.clear(nameField());
    await userEvent.type(nameField(), '   ');
    await saveName();

    await waitFor(() =>
      expect(nameField()).toHaveAccessibleErrorMessage(resources.auth.validation.nameRequired),
    );
    expect(requests).toBe(0);
  });

  it('shows a failed save under the name field', async () => {
    server.use(mockApiError('post', API_ROUTE.authUpdateUser, 500));
    await renderPage('profile');

    await userEvent.type(nameField(), ' Lovelace');
    await saveName();

    await waitFor(() =>
      expect(nameField()).toHaveAccessibleErrorMessage(resources.auth.errors.unknown),
    );
  });
});

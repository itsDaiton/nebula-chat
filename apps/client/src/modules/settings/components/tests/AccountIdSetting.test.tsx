import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { holdSession } from '@/test/auth';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  account,
  renderPage,
  setUpSettingsTests,
} from '@/modules/settings/components/tests/settingsPage';

setUpSettingsTests();

describe('AccountIdSetting', () => {
  beforeEach(async () => {
    await holdSession({ isAnonymous: false });
  });

  it("shows the user's account ID and copies it", async () => {
    const user = userEvent.setup();
    await renderPage('account');

    expect(screen.getByText('user-1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: account.accountId.copyLabel }));

    expect(await navigator.clipboard.readText()).toBe('user-1');
  });
});

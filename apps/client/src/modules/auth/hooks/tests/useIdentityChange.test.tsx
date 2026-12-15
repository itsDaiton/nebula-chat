import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { useIdentityChange } from '@/modules/auth/hooks/useIdentityChange';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { createTestQueryClient } from '@/test/render';
import { renderInRouter } from '@/test/renderRoute';

const SwitchIdentity = () => {
  const changeIdentity = useIdentityChange();
  return (
    <button type="button" onClick={changeIdentity}>
      Switch identity
    </button>
  );
};

const switchIdentity = async (options: Parameters<typeof renderInRouter>[1] = {}) => {
  const rendered = await renderInRouter(<SwitchIdentity />, options);
  await userEvent.click(screen.getByRole('button', { name: 'Switch identity' }));
  return rendered;
};

beforeEach(() => {
  useChatStreamStore.setState({ isMessageAllowanceReached: false });
  useSettingsDialogStore.setState({ isOpen: false });
});

describe('useIdentityChange', () => {
  it("drops the previous user's server state but keeps the session bootstrap", async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['sessions'], []);
    queryClient.setQueryData(authQueryKeys.sessionBootstrap, true);

    await switchIdentity({ queryClient });

    expect(queryClient.getQueryData(['sessions'])).toBeUndefined();
    expect(queryClient.getQueryData(authQueryKeys.sessionBootstrap)).toBe(true);
  });

  it('returns to the chat root', async () => {
    const { router } = await switchIdentity({ path: '/s/abc' });

    expect(router.state.location.pathname).toBe('/');
  });

  it('returns to the CLI code a sign-in was for', async () => {
    const { router } = await switchIdentity({ path: '/?device=WDJB-MJHT' });

    expect(router.state.location.pathname).toBe('/device');
    expect(router.state.location.search).toEqual({ user_code: 'WDJB-MJHT' });
  });

  it('forgets that the previous Guest reached their message allowance', async () => {
    useChatStreamStore.setState({ isMessageAllowanceReached: true });

    await switchIdentity();

    expect(useChatStreamStore.getState().isMessageAllowanceReached).toBe(false);
  });

  it("closes the previous user's Settings dialog", async () => {
    useSettingsDialogStore.setState({ isOpen: true });

    await switchIdentity();

    expect(useSettingsDialogStore.getState().isOpen).toBe(false);
  });
});

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { getGetSpendAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { getListOwnKeysQueryKey } from '@/libs/api/generated/own-keys/own-keys';
import { getListOwnKeysMockHandler } from '@/libs/api/generated/own-keys/own-keys.msw';
import { sessionBootstrapOptions } from '@/modules/auth/utils/sessionBootstrap';
import { ChatStarters } from '@/modules/chat/components/ChatStarters';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { resources } from '@/resources';
import { aCappedSpendAllowance } from '@/test/allowance';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession, resetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { createTestQueryClient, renderWithProviders } from '@/test/render';

beforeEach(async () => {
  useMessageStore.setState({ message: '' });
  await holdSession({ isAnonymous: false, emailVerified: true });
});

describe('ChatStarters', () => {
  it('offers four starter prompts from the pool', async () => {
    renderWithProviders(<ChatStarters />);

    const prompts = resources.chat.starters.map(({ prompt }) => prompt);
    const shown = (await screen.findAllByRole('button')).map((button) => button.textContent);
    expect(shown).toHaveLength(4);
    expect(new Set(shown).size).toBe(4);
    for (const prompt of shown) expect(prompts).toContain(prompt);
  });

  it('offers a Guest none', async () => {
    await holdSession({ isAnonymous: true });
    renderWithProviders(<ChatStarters />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('keeps no unseen place for them once no session can be had', async () => {
    resetSession();
    server.use(mockApiError('get', API_ROUTE.authSession, 500));
    const queryClient = createTestQueryClient();
    renderWithProviders(<ChatStarters />, { queryClient });
    expect(screen.getAllByRole('button', { hidden: true })).toHaveLength(4);

    await queryClient.query(sessionBootstrapOptions).catch(() => undefined);

    await waitFor(() => expect(screen.queryAllByRole('button', { hidden: true })).toHaveLength(0));
  });

  it('offers none once the allowance is spent, as there is no composer to fill', async () => {
    server.use(
      getGetSpendAllowanceMockHandler(aCappedSpendAllowance(0)),
      getListOwnKeysMockHandler({ enabled: true, keys: [] }),
    );
    renderWithProviders(<ChatStarters />);

    await waitFor(() => expect(screen.queryAllByRole('button')).toHaveLength(0));
  });

  it('still offers them at a spent allowance to a user whose own key works', async () => {
    server.use(
      getGetSpendAllowanceMockHandler(aCappedSpendAllowance(0)),
      getListOwnKeysMockHandler({
        enabled: true,
        keys: [
          {
            provider: 'openai',
            lastFour: 'abcd',
            status: 'valid',
            updatedAt: '2026-06-15T11:00:00.000Z',
          },
        ],
      }),
    );
    const queryClient = createTestQueryClient();
    renderWithProviders(<ChatStarters />, { queryClient });

    await waitFor(() => expect(queryClient.getQueryData(getListOwnKeysQueryKey())).toBeDefined());
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('fills the composer with the prompt picked, without sending it', async () => {
    renderWithProviders(<ChatStarters />);
    const first = (await screen.findAllByRole('button'))[0]!;
    const prompt = first.textContent ?? '';

    await userEvent.click(first);

    expect(useMessageStore.getState().message).toBe(prompt);
  });

  it('clears a starter left in the composer when the chat leaves the screen', async () => {
    const { unmount } = renderWithProviders(<ChatStarters />);
    await userEvent.click((await screen.findAllByRole('button'))[0]!);

    unmount();

    expect(useMessageStore.getState().message).toBe('');
  });

  it('keeps a draft the user has edited when the chat leaves the screen', async () => {
    const { unmount } = renderWithProviders(<ChatStarters />);
    await userEvent.click((await screen.findAllByRole('button'))[0]!);
    useMessageStore.getState().setMessage(`${useMessageStore.getState().message} and more`);

    unmount();

    expect(useMessageStore.getState().message).toContain('and more');
  });
});

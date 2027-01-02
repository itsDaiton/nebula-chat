import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SessionDetailReplyMode } from '@/libs/api/generated/model/sessionDetailReplyMode';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { getGetSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { ParametersMenu } from '@/modules/chat/components/ParametersMenu';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { resources } from '@/resources';
import { holdSession, mockSendVerificationEmail } from '@/test/auth';
import { effortCatalog } from '@/test/models';
import { server } from '@/test/msw';
import { createTestQueryClient } from '@/test/render';
import { renderInRouter } from '@/test/renderRoute';

const { parameters: text } = resources;
const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const VERIFIED = { isAnonymous: false, emailVerified: true };
const UNVERIFIED = { isAnonymous: false, emailVerified: false };
const openSessionWith = (replyMode: SessionDetailReplyMode) => {
  useChatStreamStore.setState({ sessionId: SESSION_ID });
  server.use(
    getGetSessionMockHandler({
      id: SESSION_ID,
      title: 'Chat',
      createdAt: '2026-06-15T11:00:00.000Z',
      archived: false,
      archivedAt: null,
      messageCount: 2,
      replyMode,
      mock: false,
      parameters: {},
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
  );
};

const findTrigger = (level = text.levels.medium) =>
  screen.findByRole('button', { name: text.effortNow(level) });
const level = (name: string) => screen.getByRole('menuitemradio', { name: new RegExp(`^${name}`) });

/** The menu open on `selectedModel`, for the User `holdSession` signed in. */
const openMenu = async (selectedModel = 'gpt-6-luna') => {
  useModelStore.setState({ selectedModel });
  await renderInRouter(<ParametersMenu />);
  await userEvent.click(await findTrigger());
  return within(await screen.findByRole('menu'));
};

beforeEach(() => {
  useModelStore.setState({ selectedModel: 'gpt-6-luna', parameters: {} });
  useRunModeStore.setState({ isRunMode: false });
  useChatStreamStore.setState({ sessionId: undefined });
  server.use(getGetModelCatalogMockHandler(effortCatalog));
});

describe('ParametersMenu', () => {
  it('offers exactly the levels the Model declares, on its default while unset', async () => {
    await holdSession(VERIFIED);
    const menu = await openMenu();

    const { none, low, medium, high, xhigh, max } = text.levels;
    expect(menu.getAllByRole('menuitemradio').map(({ textContent }) => textContent)).toEqual([
      none,
      low,
      `${medium}${text.default}`,
      high,
      xhigh,
      max,
    ]);
    expect(level(medium)).toBeChecked();
    expect(menu.queryByText(text.lockedUnverified)).not.toBeInTheDocument();
  });

  it('sets the level picked by keyboard and closes, and unsets it on the default', async () => {
    await holdSession(VERIFIED);
    await openMenu();

    level(text.levels.medium).focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(useModelStore.getState().parameters).toEqual({ effort: 'high' });
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await userEvent.click(await findTrigger(text.levels.high));
    await screen.findByRole('menu');
    await userEvent.click(level(text.levels.medium));
    expect(useModelStore.getState().parameters).toEqual({});
    expect(await findTrigger()).toBeInTheDocument();
  });

  it('locks the levels above medium for a Metered user and says how to open them', async () => {
    await holdSession(UNVERIFIED);
    let verifications = 0;
    server.use(
      mockSendVerificationEmail(() => {
        verifications += 1;
      }),
    );
    // Its own default is high, which a Metered user is never given.
    const menu = await openMenu('claude-sonnet-5-5');

    expect(level(text.levels.medium)).not.toHaveAttribute('aria-disabled', 'true');
    for (const name of [text.levels.high, text.levels.xhigh, text.levels.max]) {
      expect(level(name)).toHaveAttribute('aria-disabled', 'true');
      expect(level(name)).toHaveAccessibleDescription(text.lockedUnverified);
    }

    await userEvent.click(menu.getByRole('menuitem', { name: text.verify }));
    await waitFor(() => expect(verifications).toBe(1));
  });

  it('leads a Guest to an account for the higher levels', async () => {
    await holdSession({ isAnonymous: true });
    const menu = await openMenu();

    expect(menu.getByText(text.lockedGuest)).toBeInTheDocument();
    expect(menu.getByRole('menuitem', { name: resources.account.signUp })).toHaveAttribute(
      'href',
      '/auth',
    );
  });

  describe('is hidden', () => {
    const expectHidden = async () => {
      const queryClient = createTestQueryClient();
      await renderInRouter(<ParametersMenu />, { queryClient });
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(
        screen.queryByRole('button', { name: new RegExp(text.effort) }),
      ).not.toBeInTheDocument();
    };

    beforeEach(() => holdSession(VERIFIED));

    it('in a Run Session, whose Agents carry their own Parameters', async () => {
      openSessionWith('run');
      await expectHidden();
    });

    it('while a Run is drafted on a new chat', async () => {
      useRunModeStore.setState({ isRunMode: true });
      await expectHidden();
    });

    it('for a Model that takes no effort', async () => {
      useModelStore.setState({ selectedModel: 'claude-haiku-4-5' });
      await expectHidden();
    });

    it('for a Model that takes no sends', async () => {
      server.use(
        getGetModelCatalogMockHandler({
          ...effortCatalog,
          models: effortCatalog.models.map((model) => ({ ...model, retired: true })),
        }),
      );
      await expectHidden();
    });
  });

  it('shows in a Direct Session', async () => {
    await holdSession(VERIFIED);
    openSessionWith('direct');
    await renderInRouter(<ParametersMenu />);
    expect(await findTrigger()).toBeInTheDocument();
  });
});

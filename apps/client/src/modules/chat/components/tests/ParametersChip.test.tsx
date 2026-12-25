import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SessionDetailReplyMode } from '@/libs/api/generated/model/sessionDetailReplyMode';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { getGetSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { ParametersChip } from '@/modules/chat/components/ParametersChip';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { resources } from '@/resources';
import { holdSession, mockSendVerificationEmail } from '@/test/auth';
import { effortCatalog } from '@/test/models';
import { server } from '@/test/msw';
import { createTestQueryClient } from '@/test/render';
import { renderInRouter } from '@/test/renderRoute';
import { stubViewport } from '@/test/viewport';

const { parameters: text } = resources;
const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const VERIFIED = { isAnonymous: false, emailVerified: true };
const UNVERIFIED = { isAnonymous: false, emailVerified: false };
const DEFAULT = 'Default (medium)';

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
      parameters: {},
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
  );
};

const findChip = (effort = DEFAULT) => screen.findByRole('button', { name: text.chip(effort) });
const slider = () => screen.getByRole('slider', { name: text.effort });

/** The chip on `selectedModel` with its panel open, for the User `holdSession` signed in. */
const openChip = async (selectedModel = 'gpt-6-luna') => {
  useModelStore.setState({ selectedModel });
  await renderInRouter(<ParametersChip />);
  await userEvent.click(await findChip());
  return within(await screen.findByRole('dialog', { name: text.title }));
};

beforeEach(() => {
  stubViewport(true);
  useModelStore.setState({ selectedModel: 'gpt-6-luna', parameters: {} });
  useRunModeStore.setState({ isRunMode: false });
  useChatStreamStore.setState({ sessionId: undefined });
  server.use(getGetModelCatalogMockHandler(effortCatalog));
});

describe('ParametersChip', () => {
  it('offers exactly the levels the Model declares, standing on its default while unset', async () => {
    await holdSession(VERIFIED);
    const panel = await openChip();

    const levels = panel.getAllByText(/^(none|low|medium|high|xhigh|max)$/);
    expect(levels.map(({ textContent }) => textContent)).toEqual([
      'none',
      'low',
      'medium',
      'high',
      'xhigh',
      'max',
    ]);
    expect(panel.getByText(DEFAULT)).toBeInTheDocument();
    expect(slider()).toHaveAttribute('aria-valuetext', 'medium');
    expect(panel.queryByText(text.lockedUnverified, { exact: false })).not.toBeInTheDocument();
  });

  it('moves by keyboard level by level, announcing each by name, and resets', async () => {
    await holdSession(VERIFIED);
    const panel = await openChip();

    slider().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'high');
    await userEvent.keyboard('{End}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'max');
    expect(useModelStore.getState().parameters).toEqual({ effort: 'max' });
    expect(await findChip('max')).toBeInTheDocument();

    await userEvent.click(panel.getByRole('button', { name: text.reset }));
    expect(useModelStore.getState().parameters).toEqual({});
    expect(await findChip()).toBeInTheDocument();
  });

  it('stops a Metered user at medium and says how to go higher', async () => {
    await holdSession(UNVERIFIED);
    let verifications = 0;
    server.use(
      mockSendVerificationEmail(() => {
        verifications += 1;
      }),
    );
    // Its own default is high, which a Metered user is never given.
    const panel = await openChip('claude-sonnet-5-5');

    expect(slider()).toHaveAccessibleDescription(new RegExp(text.lockedUnverified));
    slider().focus();
    await userEvent.keyboard('{End}{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'medium');
    expect(useModelStore.getState().parameters).toEqual({});

    await userEvent.keyboard('{Home}{End}');
    expect(useModelStore.getState().parameters).toEqual({ effort: 'medium' });

    await userEvent.click(panel.getByRole('button', { name: text.verify }));
    await waitFor(() => expect(verifications).toBe(1));
  });

  it('leads a Guest to an account for the higher levels', async () => {
    await holdSession({ isAnonymous: true });
    const panel = await openChip();

    expect(panel.getByText(text.lockedGuest, { exact: false })).toBeInTheDocument();
    expect(panel.getByRole('link', { name: resources.account.signUp })).toHaveAttribute(
      'href',
      '/auth',
    );
  });

  it('shows only its icon on a phone, where the panel is a sheet', async () => {
    stubViewport(false);
    await holdSession(VERIFIED);
    await renderInRouter(<ParametersChip />);

    expect(await findChip()).toHaveTextContent('');
    await userEvent.click(await findChip());
    expect(await screen.findByRole('dialog', { name: text.title })).toBeInTheDocument();
    expect(slider()).toHaveAttribute('aria-valuetext', 'medium');
  });

  describe('is hidden', () => {
    const expectHidden = async () => {
      const queryClient = createTestQueryClient();
      await renderInRouter(<ParametersChip />, { queryClient });
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(screen.queryByRole('button', { name: /Parameters/ })).not.toBeInTheDocument();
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
    await renderInRouter(<ParametersChip />);
    expect(await findChip()).toBeInTheDocument();
  });
});

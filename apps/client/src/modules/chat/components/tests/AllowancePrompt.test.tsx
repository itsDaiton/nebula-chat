import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  getGetMessageAllowanceMockHandler,
  getGetSpendAllowanceMockHandler,
} from '@/libs/api/generated/chat/chat.msw';
import { AllowancePrompt } from '@/modules/chat/components/AllowancePrompt';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { resources } from '@/resources';
import { aCappedSpendAllowance, aMeteredAllowance } from '@/test/allowance';
import { holdSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderInRouter } from '@/test/renderRoute';

const { messageAllowance, spendAllowance } = resources.chat;

const GUEST = { isAnonymous: true };
const VERIFIED = { isAnonymous: false, emailVerified: true };

const renderPrompt = async (session: Parameters<typeof holdSession>[0]) => {
  await holdSession(session);
  return renderInRouter(<AllowancePrompt />);
};

beforeEach(() => {
  useChatStreamStore.setState({ allowanceReached: null });
  server.use(
    getGetMessageAllowanceMockHandler(aMeteredAllowance(4)),
    getGetSpendAllowanceMockHandler(aCappedSpendAllowance(0.5)),
  );
});

describe('AllowancePrompt for a Guest', () => {
  it('asks a Guest who reached the allowance to register or sign in', async () => {
    useChatStreamStore.setState({ allowanceReached: 'message' });
    await renderPrompt(GUEST);

    const prompt = await screen.findByRole('alert');
    expect(prompt).toHaveTextContent(messageAllowance.title);
    expect(prompt).toHaveTextContent(messageAllowance.description);
  });

  it('takes the Guest to the auth page', async () => {
    useChatStreamStore.setState({ allowanceReached: 'message' });
    const { router } = await renderPrompt(GUEST);

    await userEvent.click(await screen.findByRole('link', { name: messageAllowance.action }));

    expect(router.state.location.pathname).toBe('/auth');
  });

  it('asks a Guest to register as soon as the allowance is spent, before any refused send', async () => {
    server.use(getGetMessageAllowanceMockHandler(aMeteredAllowance(0)));
    await renderPrompt(GUEST);

    expect(await screen.findByRole('alert')).toHaveTextContent(messageAllowance.title);
  });

  it('stays hidden until the allowance is reached', async () => {
    await renderPrompt(GUEST);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['a verified user', VERIFIED],
    [
      'an unverified user, whose wall is the verify-email reminder',
      { isAnonymous: false, emailVerified: false },
    ],
  ])('never shows the message wall to %s', async (_case, session) => {
    useChatStreamStore.setState({ allowanceReached: 'message' });
    await renderPrompt(session);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('AllowancePrompt for a verified user', () => {
  it('explains the refusal and names the reset date once the allowance is spent', async () => {
    server.use(getGetSpendAllowanceMockHandler(aCappedSpendAllowance(0)));
    await renderPrompt(VERIFIED);

    const prompt = await screen.findByRole('alert');
    expect(prompt).toHaveTextContent(spendAllowance.title);
    expect(prompt).toHaveTextContent('Sending resumes 1 Dec.');
  });

  it('shows after a refused send even while the read still says money is left', async () => {
    useChatStreamStore.setState({ allowanceReached: 'spend' });
    await renderPrompt(VERIFIED);

    expect(await screen.findByRole('alert')).toHaveTextContent(spendAllowance.title);
  });

  it('stays hidden while there is allowance left', async () => {
    await renderPrompt(VERIFIED);

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});

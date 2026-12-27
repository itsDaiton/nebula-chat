import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatEmptyState } from '@/modules/chat/components/ChatEmptyState';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { resources } from '@/resources';
import { aSession, mockGetSession, refreshSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderWithProviders } from '@/test/render';

afterEach(() => {
  vi.useRealTimers();
});

describe('ChatEmptyState', () => {
  it('greets by the hour of the clock', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 27, 19, 10));
    server.use(mockGetSession(aSession()));
    renderWithProviders(<ChatEmptyState sessionId={undefined} />);
    refreshSession();

    expect(await screen.findByRole('heading', { name: 'Good evening' })).toBeInTheDocument();
  });

  it('greets a Registered user by first name, with a hint that turns Run on and off', async () => {
    server.use(mockGetSession(aSession({ isAnonymous: false })));
    renderWithProviders(<ChatEmptyState sessionId={undefined} />);
    refreshSession();

    expect(
      await screen.findByRole('heading', { name: /^Good (morning|afternoon|evening), Ada$/ }),
    ).toBeInTheDocument();
    const { on, off } = resources.chat.runHint;
    expect(screen.getByText(off.rest)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: off.action }));
    expect(useRunModeStore.getState().isRunMode).toBe(true);
    expect(screen.getByText(on.rest)).toBeInTheDocument();
    // The same button, so the keyboard stays where it was.
    expect(screen.getByRole('button', { name: on.action })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: on.action }));
    expect(useRunModeStore.getState().isRunMode).toBe(false);
  });

  it('greets a Guest without a name and points them at signing up', async () => {
    server.use(mockGetSession(aSession()));
    renderWithProviders(<ChatEmptyState sessionId={undefined} />);
    refreshSession();

    expect(
      await screen.findByRole('heading', { name: /^Good (morning|afternoon|evening)$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(resources.chat.guestHint)).toBeInTheDocument();
  });

  it('shows the empty-session copy for an existing session', () => {
    renderWithProviders(<ChatEmptyState sessionId="c1" />);

    expect(screen.getByText(resources.chat.emptySession)).toBeInTheDocument();
    expect(screen.getByText(resources.chat.emptySessionHint)).toBeInTheDocument();
  });
});

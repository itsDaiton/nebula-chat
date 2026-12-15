import { act, screen, waitFor, within } from '@testing-library/react';
import { resources } from '@/resources';
import { describe, expect, it, vi } from 'vitest';
import { sessions, renderPanel, rowFor, setUpLeftPanelTests } from '@/test/leftPanel';

setUpLeftPanelTests();

describe('SessionListItem', () => {
  it('shows the Sessions heading with its count and each compact relative time', async () => {
    await renderPanel();

    await screen.findByText(sessions[0].title);
    expect(screen.getByText(resources.sidebar.sessions)).toBeInTheDocument();
    expect(screen.getByLabelText(resources.sidebar.count)).toHaveTextContent('2');
    expect(within(rowFor(sessions[0].title)).getByText('2m')).toBeInTheDocument();
    expect(within(rowFor(sessions[1].title)).getByText('3h')).toBeInTheDocument();
  });

  it('keeps the times moving as time passes', async () => {
    await renderPanel();
    await screen.findByText(sessions[0].title);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    await waitFor(() =>
      expect(within(rowFor(sessions[0].title)).getByText('3m')).toBeInTheDocument(),
    );
  });
});

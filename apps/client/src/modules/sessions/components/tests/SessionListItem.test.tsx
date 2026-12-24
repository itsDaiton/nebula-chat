import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resources } from '@/resources';
import { describe, expect, it } from 'vitest';
import { FIRST, sessions, renderPanel, setUpLeftPanelTests } from '@/test/leftPanel';

setUpLeftPanelTests();

describe('SessionListItem', () => {
  it('links to its Session', async () => {
    await renderPanel();

    const row = await screen.findByRole('link', { name: sessions[0].title });

    expect(row).toHaveAttribute('href', `/s/${FIRST}`);
  });

  it('names the Session on the archive button and only the action in its tooltip', async () => {
    await renderPanel();
    await screen.findByText(sessions[0].title);

    await userEvent.hover(
      screen.getByRole('button', { name: `${resources.sessions.archive} ${sessions[0].title}` }),
    );

    expect(await screen.findByText(resources.sessions.archive)).toBeVisible();
  });
});

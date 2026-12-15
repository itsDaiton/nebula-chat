import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resources } from '@/resources';
import { describe, expect, it } from 'vitest';
import { renderPanel, panel, setUpLeftPanelTests } from '@/test/leftPanel';

setUpLeftPanelTests();

describe('the left panel navigation', () => {
  it('lists the navigation rows with their keyboard hints and the Soon labels', async () => {
    await renderPanel();

    expect(await panel().findByRole('button', { name: /New chat/ })).toHaveTextContent('E');
    expect(panel().getByRole('button', { name: /Search/ })).toHaveTextContent('K');
    expect(screen.getByText('Files').closest('[aria-disabled]')).toHaveTextContent('soon');
    expect(screen.getByText('AI Studio').closest('[aria-disabled]')).toHaveTextContent('soon');
    expect(document.querySelectorAll('aside kbd').length).toBeGreaterThanOrEqual(4);
  });

  it('opens the search from the Search row', async () => {
    await renderPanel();

    await userEvent.click(await panel().findByRole('button', { name: /Search/ }));

    expect(await screen.findByPlaceholderText(resources.commandPalette.placeholder)).toBeVisible();
  });
});

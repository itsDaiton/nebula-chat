import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '@/shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { renderWithProviders } from '@/test/render';

describe('DropdownMenu', () => {
  it('shows a spinner and marks a loading item busy and disabled', async () => {
    renderWithProviders(
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button />}>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem loading>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));

    const item = await screen.findByRole('menuitem', { name: 'Sign out' });
    expect(item).toHaveAttribute('aria-busy', 'true');
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item.querySelector('[data-slot="spinner"]')).not.toBeNull();
  });
});

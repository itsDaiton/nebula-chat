import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/shared/components/ui/command';
import { resources } from '@/resources';
import { renderWithProviders } from '@/test/render';

const palette = (onSelect = vi.fn()) => (
  <Command>
    <CommandInput placeholder="Search" />
    <CommandList>
      <CommandEmpty>No results</CommandEmpty>
      <CommandGroup heading="Actions">
        <CommandItem onSelect={onSelect}>
          New chat <CommandShortcut>⌘E</CommandShortcut>
        </CommandItem>
        <CommandSeparator />
        <CommandItem>Settings</CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
);

describe('Command', () => {
  it('opens as a dialog named by its title', () => {
    renderWithProviders(<CommandDialog open>{palette()}</CommandDialog>);

    expect(
      screen.getByRole('dialog', { name: resources.ui.commandPalette.title }),
    ).toHaveAccessibleDescription(resources.ui.commandPalette.description);
  });
});

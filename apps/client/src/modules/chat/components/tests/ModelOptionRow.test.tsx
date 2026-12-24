import { render, screen } from '@testing-library/react';
import { Command, CommandList } from '@/shared/components/ui/command';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { ModelOptionRow } from '@/modules/chat/components/ModelOptionRow';
import type { ModelOptionRowProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { testCatalog } from '@/test/models';
import { describe, expect, it, vi } from 'vitest';

const model = testCatalog.models.find(({ id }) => id === 'gpt-5')!;

const renderRow = (props: Partial<ModelOptionRowProps> = {}) =>
  render(
    <TooltipProvider>
      <Command>
        <CommandList>
          <ModelOptionRow
            model={model}
            valuePrefix=""
            isSelected={false}
            isFavorite={false}
            block={null}
            query=""
            onSelect={vi.fn()}
            onToggleFavorite={vi.fn()}
            {...props}
          />
        </CommandList>
      </Command>
    </TooltipProvider>,
  );

describe('ModelOptionRow', () => {
  it('offers to favorite a Model that is not one', () => {
    renderRow();

    expect(
      screen.getByRole('button', { name: resources.chat.modelPicker.addFavorite('GPT-5') }),
    ).toBeInTheDocument();
  });

  it('marks what the search matched in the Model name', () => {
    renderRow({ query: 'gpt' });

    expect(screen.getByText('GPT').tagName).toBe('MARK');
  });

  it('offers to unfavorite a favorite', () => {
    renderRow({ isFavorite: true });

    expect(
      screen.getByRole('button', { name: resources.chat.modelPicker.removeFavorite('GPT-5') }),
    ).toBeInTheDocument();
  });
});

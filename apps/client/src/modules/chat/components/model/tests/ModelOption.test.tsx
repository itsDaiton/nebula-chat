import { render, screen } from '@testing-library/react';
import { Command, CommandList } from '@/shared/components/ui/command';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { ModelOption } from '@/modules/chat/components/model/ModelOption';
import type { ModelOptionProps } from '@/modules/chat/types/types';
import { testCatalog } from '@/test/models';
import { describe, expect, it, vi } from 'vitest';

const model = testCatalog.models.find(({ id }) => id === 'gpt-5')!;

const renderRow = (props: Partial<ModelOptionProps> = {}) =>
  render(
    <TooltipProvider>
      <Command>
        <CommandList>
          <ModelOption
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

describe('ModelOption', () => {
  it('marks what the search matched in the Model name', () => {
    renderRow({ query: 'gpt' });

    expect(screen.getByText('GPT').tagName).toBe('MARK');
  });
});

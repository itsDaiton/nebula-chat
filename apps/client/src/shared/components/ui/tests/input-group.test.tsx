import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/shared/components/ui/input-group';
import { renderWithProviders } from '@/test/render';

describe('InputGroup', () => {
  it('defaults an action button to type="button" so it never submits a form', () => {
    renderWithProviders(
      <InputGroup>
        <InputGroupAddon align="block-end">
          <InputGroupButton>Send</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );

    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('type', 'button');
  });
});

import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FieldError } from '@/shared/components/ui/field';
import { renderWithProviders } from '@/test/render';

describe('Field', () => {
  it('shows a repeated error once', () => {
    renderWithProviders(<FieldError errors={[{ message: 'Required' }, { message: 'Required' }]} />);

    expect(screen.getByRole('alert')).toHaveTextContent(/^Required$/);
  });

  it('lists several distinct errors', () => {
    renderWithProviders(<FieldError errors={[{ message: 'Too short' }, { message: 'Taken' }]} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Too short',
      'Taken',
    ]);
  });

  it('renders nothing without an error', () => {
    renderWithProviders(<FieldError errors={[]} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('prefers its children over the errors', () => {
    renderWithProviders(<FieldError errors={[{ message: 'Taken' }]}>Pick another</FieldError>);

    expect(screen.getByRole('alert')).toHaveTextContent('Pick another');
  });
});

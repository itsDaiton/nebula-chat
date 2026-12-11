import { render, screen } from '@testing-library/react';
import { InfoIcon } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { Notice } from '@/shared/components/Notice';

describe('Notice', () => {
  it('renders its text as a note', () => {
    render(<Notice icon={InfoIcon}>Heads up</Notice>);
    expect(screen.getByRole('note')).toHaveTextContent('Heads up');
  });

  it('tints a warning and keeps the caller class', () => {
    render(
      <Notice icon={InfoIcon} tone="warning" className="mt-4">
        Careful
      </Notice>,
    );
    expect(screen.getByRole('note')).toHaveClass('text-warning', 'mt-4');
  });
});

import { render, screen } from '@testing-library/react';
import { InfoIcon } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { Notice } from '@/shared/components/states/Notice';

describe('Notice', () => {
  it('renders its text as a note', () => {
    render(<Notice icon={InfoIcon}>Heads up</Notice>);
    expect(screen.getByRole('note')).toHaveTextContent('Heads up');
  });
});

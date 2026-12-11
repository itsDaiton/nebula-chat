import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { UsageViewShell } from '@/modules/admin/usage/components/UsageViewShell';
import type { UsageViewShellProps } from '@/modules/admin/usage/types/types';

const base: UsageViewShellProps = {
  label: 'Models',
  loadingLabel: 'Loading',
  errorText: 'Failed',
  emptyText: 'Nothing',
  isPending: false,
  isError: false,
  isStale: false,
  isEmpty: false,
  children: <p>data</p>,
};

describe('UsageViewShell', () => {
  it('renders its children when settled', () => {
    render(<UsageViewShell {...base} />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('data')).toBeInTheDocument();
  });

  it('shows the skeleton while pending', () => {
    render(<UsageViewShell {...base} isPending />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows the error and empty notes', () => {
    render(<UsageViewShell {...base} isError isEmpty />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('marks itself busy and dimmed when stale', () => {
    render(<UsageViewShell {...base} isStale />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'true');
  });
});

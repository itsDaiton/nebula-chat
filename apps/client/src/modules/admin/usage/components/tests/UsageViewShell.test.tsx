import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { UsageViewShell } from '@/modules/admin/usage/components/UsageViewShell';
import { useUsageTableStore } from '@/modules/admin/usage/stores/useUsageTableStore';
import type { UsageViewShellProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const settled = { isPending: false, isError: false, isPlaceholderData: false };
const base: UsageViewShellProps = {
  text: { dataLabel: 'Models', loading: 'Loading', loadFailed: 'Failed', empty: 'Nothing' },
  query: settled,
  content: { note: 'a note', chart: <p>chart</p>, table: <p>table</p> },
};

beforeEach(() => useUsageTableStore.setState({ asTable: false }));

describe('UsageViewShell', () => {
  it('shows the chart when settled, and the table once asked for', async () => {
    render(<UsageViewShell {...base} />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('chart')).toBeInTheDocument();
    expect(screen.queryByText('table')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: resources.admin.usage.viewAsTable }));

    expect(screen.getByText('table')).toBeInTheDocument();
    expect(screen.queryByText('chart')).not.toBeInTheDocument();
  });

  it('shows the skeleton while pending', () => {
    render(<UsageViewShell {...base} query={{ ...settled, isPending: true }} content={null} />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows the error note', () => {
    render(<UsageViewShell {...base} query={{ ...settled, isError: true }} content={null} />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('shows the empty note', () => {
    render(<UsageViewShell {...base} content="empty" />);
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('marks itself busy and dimmed when stale', () => {
    render(<UsageViewShell {...base} query={{ ...settled, isPlaceholderData: true }} />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'true');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ViewShell } from '@/modules/admin/usage/components/chart/ViewShell';
import { useUsageTableStore } from '@/modules/admin/usage/stores/table';
import type { ViewShellProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const settled = { isPending: false, isError: false, isPlaceholderData: false };
const base: ViewShellProps = {
  text: { dataLabel: 'Models', loading: 'Loading', loadFailed: 'Failed', empty: 'Nothing' },
  query: settled,
  content: { note: 'a note', chart: <p>chart</p>, table: <p>table</p> },
};

beforeEach(() => useUsageTableStore.setState({ asTable: false }));

describe('ViewShell', () => {
  it('shows the chart when settled, and the table once asked for', async () => {
    render(<ViewShell {...base} />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('chart')).toBeInTheDocument();
    expect(screen.queryByText('table')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: resources.admin.usage.viewAsTable }));

    expect(screen.getByText('table')).toBeInTheDocument();
    expect(screen.queryByText('chart')).not.toBeInTheDocument();
  });

  it('shows the skeleton while pending', () => {
    render(<ViewShell {...base} query={{ ...settled, isPending: true }} content={null} />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows the error note', () => {
    render(<ViewShell {...base} query={{ ...settled, isError: true }} content={null} />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('shows the empty note', () => {
    render(<ViewShell {...base} content="empty" />);
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('marks itself busy and dimmed when stale', () => {
    render(<ViewShell {...base} query={{ ...settled, isPlaceholderData: true }} />);
    expect(screen.getByRole('region', { name: 'Models' })).toHaveAttribute('aria-busy', 'true');
  });
});

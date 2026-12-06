import { UsageDayTable } from '@/modules/admin/usage/components/UsageDayTable';
import type { UsageRunsTableProps } from '@/modules/admin/usage/types/types';
import { formatCount } from '@/shared/utils/format/number';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The chart's data as a table: a day per row, an outcome per column. */
export const UsageRunsTable = ({ series }: UsageRunsTableProps) => (
  <UsageDayTable
    caption={text.runs.tableCaption}
    days={series.days}
    columns={series.outcomes.map(({ outcome, values }) => ({
      key: outcome,
      label: text.runs.outcomes[outcome],
      cell: (i) => formatCount(values[i] ?? 0),
    }))}
  />
);

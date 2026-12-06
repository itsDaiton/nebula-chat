import { UsageDayTable } from '@/modules/admin/usage/components/UsageDayTable';
import { useModelCatalog } from '@/shared/hooks/useModelCatalog';
import type { UsageTableProps } from '@/modules/admin/usage/types/types';
import { dayTotals, displayValue, usageSeriesLabel } from '@/modules/admin/usage/utils/usageData';
import { formatSeriesValue } from '@/modules/admin/usage/utils/usageFormat';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The chart's data as a table: a day per row, a Model per column. */
export const UsageTable = ({ series, metric, view }: UsageTableProps) => {
  const { getModelLabel } = useModelCatalog();
  const totals = dayTotals(series);

  return (
    <UsageDayTable
      caption={text.tableCaption(text.metrics[metric])}
      days={series.days}
      columns={series.series.map((item) => ({
        key: item.key,
        label: usageSeriesLabel(item, getModelLabel),
        cell: (i) => formatSeriesValue(metric, view, displayValue(item.values[i], totals[i], view)),
      }))}
    />
  );
};

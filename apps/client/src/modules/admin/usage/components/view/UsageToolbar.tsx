import { GetModelUsageSeriesRange } from '@/libs/api/generated/model/getModelUsageSeriesRange';
import { Toolbar } from '@/modules/admin/shared/components/filters/Toolbar';
import { AudienceFilter } from '@/modules/admin/usage/components/view/AudienceFilter';
import { ModelFilter } from '@/modules/admin/usage/components/view/ModelFilter';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import type { UsageToolbarProps } from '@/modules/admin/usage/types/types';
import { USAGE_TABS } from '@/modules/admin/usage/utils/usageSearch';
import { resources } from '@/resources';

const text = resources.admin.usage;

const metricOptions = USAGE_TABS.map((value) => ({ value, label: text.metrics[value] }));
const rangeOptions = Object.values(GetModelUsageSeriesRange).map((value) => ({
  value,
  label: value,
}));
const viewOptions = (['share', 'volume'] as const).map((value) => ({
  value,
  label: text.views[value],
}));
/** Every choice here is written to the URL, so the page is a link. */
export const UsageToolbar = ({ params, onChange }: UsageToolbarProps) => (
  <Toolbar label={text.toolbar}>
    <SegmentedControl
      label={text.metric}
      value={params.metric}
      options={metricOptions}
      onChange={(metric) => onChange({ metric })}
    />
    <SegmentedControl
      label={text.range}
      value={params.range}
      options={rangeOptions}
      onChange={(range) => onChange({ range })}
    />
    {params.metric !== 'runs' && (
      <SegmentedControl
        label={text.view}
        value={params.view}
        options={viewOptions}
        onChange={(view) => onChange({ view })}
      />
    )}
    <span className="grow" />
    {params.metric !== 'runs' && (
      <ModelFilter
        selected={params.models}
        metric={params.metric}
        onChange={(models) => onChange({ models })}
      />
    )}
    <AudienceFilter audience={params.audience} onChange={(audience) => onChange({ audience })} />
  </Toolbar>
);

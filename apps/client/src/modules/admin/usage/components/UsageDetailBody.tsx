import { UsageDetailRow } from '@/modules/admin/usage/components/UsageDetailRow';
import type { UsageDetailBodyProps } from '@/modules/admin/usage/types/types';
import { orDash } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import { resources } from '@/resources';
import { Sparkline } from '@/shared/components/charts/Sparkline';

const text = resources.admin.usage.detail;

export const UsageDetailBody = ({ detail }: UsageDetailBodyProps) => (
  <>
    <dl className="m-0 flex flex-col gap-2.5">
      <UsageDetailRow label={text.prompts} value={formatCount(detail.prompts)} />
      <UsageDetailRow
        label={text.input}
        value={orDash(detail.inputPerCall, (v) => text.tokens(formatCount(v)))}
      />
      <UsageDetailRow
        label={text.output}
        value={orDash(detail.outputPerCall, (v) => text.tokens(formatCount(v)))}
      />
      <UsageDetailRow label={text.cost} value={orDash(detail.costPerCall, formatUsd)} />
      <UsageDetailRow label={text.cacheReplays} value={formatCount(detail.cacheReplays)} />
      <UsageDetailRow
        label={text.completion}
        value={orDash(detail.completionRate, formatPercent)}
      />
      <UsageDetailRow label={text.duration} value={orDash(detail.avgDurationMs, formatDuration)} />
    </dl>
    <div className="flex flex-col gap-2">
      <div className="text-[13px] text-muted-foreground">{text.trend(detail.trend.length)}</div>
      <Sparkline values={detail.trend} label={text.trendLabel} />
    </div>
  </>
);

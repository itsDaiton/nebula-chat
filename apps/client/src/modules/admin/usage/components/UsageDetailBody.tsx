import type { UsageDetailBodyProps } from '@/modules/admin/usage/types/types';
import { orDash } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import { resources } from '@/resources';
import { Sparkline } from '@/shared/components/charts/Sparkline';

const text = resources.admin.usage.detail;

/** A Model's or an Agent's day: its call count, per-call figures and trend; both detail panels read the same facts. */
export const UsageDetailBody = ({
  detail,
  countLabel,
  count,
  trendLabel,
}: UsageDetailBodyProps) => {
  const rows = [
    [countLabel, formatCount(count)],
    [text.input, orDash(detail.inputPerCall, (v) => text.tokens(formatCount(v)))],
    [text.output, orDash(detail.outputPerCall, (v) => text.tokens(formatCount(v)))],
    [text.cost, orDash(detail.costPerCall, formatUsd)],
    [text.cacheReplays, formatCount(detail.cacheReplays)],
    [text.completion, orDash(detail.completionRate, formatPercent)],
    [text.duration, orDash(detail.avgDurationMs, formatDuration)],
  ];

  return (
    <>
      <dl className="m-0 flex flex-col gap-2.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-[13px]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-mono tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <div className="text-[13px] text-muted-foreground">{text.trend(detail.trend.length)}</div>
        <Sparkline values={detail.trend} label={trendLabel} />
      </div>
    </>
  );
};

import { useQuery } from '@tanstack/react-query';
import { XIcon } from 'lucide-react';
import { getGetRunUsageAgentDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailBody } from '@/modules/admin/usage/components/UsageDetailBody';
import { UsageDetailSkeleton } from '@/modules/admin/usage/components/UsageDetailSkeleton';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useUnpin } from '@/modules/admin/usage/hooks/useUnpin';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageAgentDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedAgent } from '@/modules/admin/usage/utils/usageRunData';
import { formatUtcDate } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

const text = resources.admin.usage.detail;
const runText = resources.admin.usage.runs.detail;

/** The Runs tab's right panel: the pinned (else costliest) Agent on the hovered day. */
export const UsageAgentDetailPanel = ({ params, onClose }: UsageAgentDetailPanelProps) => {
  const unpin = useUnpin(onClose);
  const { data: series, isPending: seriesPending } = useUsageRunSeries(params);

  const agent = series ? highlightedAgent(series, params.pinned) : null;
  const { day } = useHoveredDay(series?.days);
  const {
    data: detail,
    isError,
    isLoading: detailLoading,
  } = useQuery({
    ...getGetRunUsageAgentDetailQueryOptions({
      agent: agent ?? '',
      day: day ?? '',
      range: params.range,
      audience: params.audience,
    }),
    enabled: agent !== null && day !== null,
    meta: { inlineError: true },
  });
  const pinned = agent !== null && agent === params.pinned;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
      <div className="flex items-center gap-2.5">
        <div className="min-w-0 grow">
          <h2 className="truncate text-[15px] font-semibold">{agent ?? ''}</h2>
          {pinned && <p className="m-0 truncate font-mono text-xs text-faint">{text.pinned}</p>}
        </div>
        <IconButton variant="ghost" size="icon" label={runText.close} onClick={unpin}>
          <XIcon />
        </IconButton>
      </div>
      {day && <div className="text-[13px] text-foreground-secondary">{formatUtcDate(day)}</div>}
      {!agent && !seriesPending && (
        <p className="text-[12.5px] text-muted-foreground">{runText.empty}</p>
      )}
      {(seriesPending || detailLoading) && <UsageDetailSkeleton label={runText.loading} />}
      {isError && <p className="text-[12.5px] text-muted-foreground">{runText.loadFailed}</p>}
      {detail && (
        <UsageDetailBody
          detail={detail}
          countLabel={runText.calls}
          count={detail.calls}
          trendLabel={runText.trendLabel}
        />
      )}
    </div>
  );
};

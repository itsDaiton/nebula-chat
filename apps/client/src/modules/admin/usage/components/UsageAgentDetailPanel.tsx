import { useQuery } from '@tanstack/react-query';
import { getGetRunUsageAgentDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailBody } from '@/modules/admin/usage/components/UsageDetailBody';
import { UsageDetailFrame } from '@/modules/admin/usage/components/UsageDetailFrame';
import { useUnpinUsage } from '@/modules/admin/usage/hooks/useUnpinUsage';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useUsageHoverStore } from '@/modules/admin/usage/stores/useUsageHoverStore';
import type { UsageAgentDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedAgent } from '@/modules/admin/usage/utils/usageData';
import { resources } from '@/resources';

const text = resources.admin.usage.detail;
const runText = resources.admin.usage.runs.detail;

/** The Runs tab's right panel: the pinned (else costliest) Agent on the hovered day. */
export const UsageAgentDetailPanel = ({ params, onClose }: UsageAgentDetailPanelProps) => {
  const unpin = useUnpinUsage(onClose);
  const hoveredDay = useUsageHoverStore((state) => state.day);
  const { data: series, isPending: seriesPending } = useUsageRunSeries(params);

  const agent = series ? highlightedAgent(series, params.pinned) : null;
  const day = hoveredDay ?? series?.days.at(-1) ?? null;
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
    <UsageDetailFrame
      title={agent ?? ''}
      subtitle={pinned ? text.pinned : undefined}
      texts={runText}
      day={day}
      empty={!agent && !seriesPending}
      loading={seriesPending || detailLoading}
      failed={isError}
      onUnpin={unpin}
    >
      {detail && (
        <UsageDetailBody
          detail={detail}
          countLabel={runText.calls}
          count={detail.calls}
          trendLabel={runText.trendLabel}
        />
      )}
    </UsageDetailFrame>
  );
};

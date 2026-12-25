import { WorkflowIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getGetRunUsageAgentDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailShell } from '@/modules/admin/usage/components/UsageDetailShell';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageAgentDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedAgent } from '@/modules/admin/usage/utils/usageRunData';
import { resources } from '@/resources';

const { detail: modelText, runs } = resources.admin.usage;

/** The Runs tab's right panel: the pinned (else costliest) Agent on the hovered day. */
export const UsageAgentDetailPanel = ({ params, onClose }: UsageAgentDetailPanelProps) => {
  const { data: series, isPending } = useUsageRunSeries(params);
  const { day } = useHoveredDay(series?.days);
  const agent = (series && highlightedAgent(series, params.pinned)) ?? '';
  const { range, audience } = params;
  const { data, isError, isLoading } = useQuery({
    ...getGetRunUsageAgentDetailQueryOptions({ agent, day: day ?? '', range, audience }),
    enabled: agent !== '' && day !== null,
    meta: { inlineError: true },
  });

  return (
    <UsageDetailShell
      text={runs.detail}
      icon={agent && <WorkflowIcon className="size-5.5 shrink-0" />}
      title={agent}
      subtitle={agent === params.pinned ? modelText.pinned : ''}
      day={day}
      isLoading={isPending || isLoading}
      isError={isError}
      detail={data && { ...data, count: data.calls }}
      onClose={onClose}
    />
  );
};

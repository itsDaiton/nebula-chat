import { useSearch } from '@tanstack/react-router';
import { AgentPanel } from '@/modules/admin/usage/components/detail/AgentPanel';
import { ModelPanel } from '@/modules/admin/usage/components/detail/ModelPanel';
import type { DetailPanelProps } from '@/modules/admin/usage/types/types';
import { resolveUsageSearch } from '@/modules/admin/usage/utils/usageParams';
import { usageSearchSchema } from '@/modules/admin/usage/utils/usageSearch';

/** The Model usage page's right panel: a Model's day, or an Agent's on the Runs tab. */
export const DetailPanel = ({ onClose }: DetailPanelProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const params = resolveUsageSearch(usageSearchSchema.parse(useSearch({ strict: false })));

  return params.metric === 'runs' ? (
    <AgentPanel params={params} onClose={onClose} />
  ) : (
    <ModelPanel params={params} onClose={onClose} />
  );
};

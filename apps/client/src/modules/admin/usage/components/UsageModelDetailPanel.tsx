import { useQuery } from '@tanstack/react-query';
import { getGetModelUsageDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailShell } from '@/modules/admin/usage/components/UsageDetailShell';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageModelDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedKey } from '@/modules/admin/usage/utils/usageData';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';

const text = resources.admin.usage.detail;

/** The Model usage page's right panel: the pinned (else top) Model on the hovered day. */
export const UsageModelDetailPanel = ({ params, onClose }: UsageModelDetailPanelProps) => {
  const { models, getModelLabel } = useModelCatalog();
  const { data: series, isPending } = useUsageSeries(params);
  const { day } = useHoveredDay(series?.days);
  const model = (series && highlightedKey(series, params.pinned)) ?? '';
  const { range, audience } = params;
  const { data, isError, isLoading } = useQuery({
    ...getGetModelUsageDetailQueryOptions({ model, day: day ?? '', range, audience }),
    enabled: model !== '' && day !== null,
    meta: { inlineError: true },
  });
  const provider = findModel(models, model)?.provider;

  return (
    <UsageDetailShell
      text={text}
      icon={provider && <ProviderLogo provider={provider} className="size-6" />}
      title={model && getModelLabel(model)}
      subtitle={model && model === params.pinned ? `${model} · ${text.pinned}` : model}
      day={day}
      isLoading={isPending || isLoading}
      isError={isError}
      detail={data && { ...data, count: data.prompts }}
      onClose={onClose}
    />
  );
};

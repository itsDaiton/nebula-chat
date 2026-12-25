import { UsageDetailShell } from '@/modules/admin/usage/components/UsageDetailShell';
import { useModelUsageDetail } from '@/modules/admin/usage/hooks/useModelUsageDetail';
import type { UsageModelDetailPanelProps } from '@/modules/admin/usage/types/types';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';

const text = resources.admin.usage.detail;

/** The Model usage page's right panel: the pinned (else top) Model on the hovered day. */
export const UsageModelDetailPanel = ({ params, onClose }: UsageModelDetailPanelProps) => {
  const { models, getModelLabel } = useModelCatalog();
  const { model, day, data, isLoading, isError } = useModelUsageDetail(params);
  const provider = findModel(models, model)?.provider;

  return (
    <UsageDetailShell
      text={text}
      icon={provider && <ProviderLogo provider={provider} className="size-5.5" />}
      title={model && getModelLabel(model)}
      subtitle={model && model === params.pinned ? `${model} · ${text.pinned}` : model}
      day={day}
      isLoading={isLoading}
      isError={isError}
      detail={data && { ...data, count: data.prompts }}
      onClose={onClose}
    />
  );
};

import { useQuery } from '@tanstack/react-query';
import { getGetModelUsageDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailBody } from '@/modules/admin/usage/components/UsageDetailBody';
import { UsageDetailFrame } from '@/modules/admin/usage/components/UsageDetailFrame';
import { useUnpinUsage } from '@/modules/admin/usage/hooks/useUnpinUsage';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import { useUsageHoverStore } from '@/modules/admin/usage/stores/useUsageHoverStore';
import type { UsageModelDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedKey } from '@/modules/admin/usage/utils/usageData';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';

const text = resources.admin.usage.detail;

/** The Model usage page's right panel: the pinned (else top) Model on the hovered day. */
export const UsageModelDetailPanel = ({ params, onClose }: UsageModelDetailPanelProps) => {
  const unpin = useUnpinUsage(onClose);
  const { models, getModelLabel } = useModelCatalog();
  const hoveredDay = useUsageHoverStore((state) => state.day);
  const { data: series, isPending: seriesPending } = useUsageSeries(params);

  const model = series ? highlightedKey(series, params.pinned) : null;
  const day = hoveredDay ?? series?.days.at(-1) ?? null;
  const {
    data: detail,
    isError,
    isLoading: detailLoading,
  } = useQuery({
    ...getGetModelUsageDetailQueryOptions({
      model: model ?? '',
      day: day ?? '',
      range: params.range,
      audience: params.audience,
    }),
    enabled: model !== null && day !== null,
    meta: { inlineError: true },
  });
  const provider = findModel(models, model)?.provider;
  const pinned = model !== null && model === params.pinned;
  const subtitle = pinned ? `${model} · ${text.pinned}` : (model ?? undefined);

  return (
    <UsageDetailFrame
      logo={provider && <ProviderLogo provider={provider} className="size-6" />}
      title={model ? getModelLabel(model) : ''}
      subtitle={subtitle}
      texts={text}
      day={day}
      empty={!model && !seriesPending}
      loading={seriesPending || detailLoading}
      failed={isError}
      onUnpin={unpin}
    >
      {detail && (
        <UsageDetailBody
          detail={detail}
          countLabel={text.prompts}
          count={detail.prompts}
          trendLabel={text.trendLabel}
        />
      )}
    </UsageDetailFrame>
  );
};

import { useQuery } from '@tanstack/react-query';
import { XIcon } from 'lucide-react';
import { getGetModelUsageDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { UsageDetailBody } from '@/modules/admin/usage/components/UsageDetailBody';
import { UsageDetailSkeleton } from '@/modules/admin/usage/components/UsageDetailSkeleton';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import { useUnpin } from '@/modules/admin/usage/hooks/useUnpin';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageModelDetailPanelProps } from '@/modules/admin/usage/types/types';
import { highlightedKey } from '@/modules/admin/usage/utils/usageData';
import { formatUtcDate } from '@/shared/utils/format/date';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { IconButton } from '@/shared/components/ui/icon-button';

const text = resources.admin.usage.detail;

/** The Model usage page's right panel: the pinned (else top) Model on the hovered day. */
export const UsageModelDetailPanel = ({ params, onClose }: UsageModelDetailPanelProps) => {
  const unpin = useUnpin(onClose);

  const { models, getModelLabel } = useModelCatalog();
  const { data: series, isPending: seriesPending } = useUsageSeries(params);

  const model = series ? highlightedKey(series, params.pinned) : null;
  const { day } = useHoveredDay(series?.days);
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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
      <div className="flex items-center gap-2.5">
        {provider && <ProviderLogo provider={provider} className="size-6" />}
        <div className="min-w-0 grow">
          <h2 className="truncate text-[15px] font-semibold">
            {model ? getModelLabel(model) : ''}
          </h2>
          {model && (
            <p className="m-0 truncate font-mono text-xs text-faint">
              {pinned ? `${model} · ${text.pinned}` : model}
            </p>
          )}
        </div>
        <IconButton variant="ghost" size="icon" label={text.close} onClick={unpin}>
          <XIcon />
        </IconButton>
      </div>
      {day && <div className="text-[13px] text-foreground-secondary">{formatUtcDate(day)}</div>}
      {!model && !seriesPending && (
        <p className="text-[12.5px] text-muted-foreground">{text.empty}</p>
      )}
      {(seriesPending || detailLoading) && <UsageDetailSkeleton label={text.loading} />}
      {isError && <p className="text-[12.5px] text-muted-foreground">{text.loadFailed}</p>}
      {detail && (
        <UsageDetailBody
          detail={detail}
          countLabel={text.prompts}
          count={detail.prompts}
          trendLabel={text.trendLabel}
        />
      )}
    </div>
  );
};

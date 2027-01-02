import { getRouteApi } from '@tanstack/react-router';
import { Figures } from '@/modules/admin/shared/components/figures/Figures';
import { PageTitle } from '@/modules/admin/shared/components/page/PageTitle';
import { ModelsView } from '@/modules/admin/usage/components/view/ModelsView';
import { RunsView } from '@/modules/admin/usage/components/view/RunsView';
import { UsageTiles } from '@/modules/admin/usage/components/chart/UsageTiles';
import { UsageToolbar } from '@/modules/admin/usage/components/view/UsageToolbar';
import { useUsageTotals } from '@/modules/admin/usage/hooks/useUsageTotals';
import type { UsageSearch } from '@/modules/admin/usage/types/types';
import { resolveUsageSearch } from '@/modules/admin/usage/utils/usageParams';
import { switchDropsPin } from '@/modules/admin/usage/utils/usagePin';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { FieldError } from '@/shared/components/ui/field';
import { usePanelStore } from '@/shared/stores/panel';
import { cn } from '@/shared/utils/cn';

const route = getRouteApi('/_app/admin/usage');
const text = resources.admin.usage;

export const UsagePage = () => {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const params = resolveUsageSearch(search);
  const {
    data: totals,
    isPending: totalsPending,
    isError: totalsFailed,
    isPlaceholderData: totalsStale,
  } = useUsageTotals(params);

  const change = (next: UsageSearch) =>
    void navigate({
      search: (previous) => ({
        ...previous,
        ...next,
        ...(next.metric && switchDropsPin(params.metric, next.metric) ? { pinned: undefined } : {}),
      }),
      replace: true,
    });

  const pin = (key: string) => {
    const next = key === params.pinned ? undefined : key;
    change({ pinned: next });
    if (next) usePanelStore.getState().openRight();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PageTitle>{text.title}</PageTitle>
      <UsageToolbar params={params} onChange={change} />
      <section
        aria-label={text.tilesLabel}
        aria-busy={totalsStale}
        className={cn('px-4 pb-3.5 transition-opacity sm:px-6', totalsStale && 'opacity-60')}
      >
        {totalsFailed && <FieldError className="text-base">{text.tilesFailed}</FieldError>}
        {!totalsFailed &&
          (totalsPending ? (
            <output aria-label={text.tilesLoading}>
              <Figures>
                <SkeletonList count={6} className="h-[94px] rounded-lg" />
              </Figures>
            </output>
          ) : (
            <UsageTiles totals={totals} tab={params.metric} />
          ))}
      </section>
      {params.metric === 'runs' ? (
        <RunsView params={params} onPin={pin} />
      ) : (
        <ModelsView
          params={params}
          onPin={pin}
          onOpenRuns={() => change({ metric: 'runs', pinned: undefined })}
        />
      )}
    </div>
  );
};

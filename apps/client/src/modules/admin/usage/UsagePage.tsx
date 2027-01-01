import { getRouteApi } from '@tanstack/react-router';
import { AdminFigures } from '@/modules/admin/shared/components/AdminFigures';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { UsageModelsView } from '@/modules/admin/usage/components/UsageModelsView';
import { UsageRunsView } from '@/modules/admin/usage/components/UsageRunsView';
import { UsageTiles } from '@/modules/admin/usage/components/UsageTiles';
import { UsageToolbar } from '@/modules/admin/usage/components/UsageToolbar';
import { useUsageTotals } from '@/modules/admin/usage/hooks/useUsageTotals';
import type { UsageSearch } from '@/modules/admin/usage/types/types';
import { resolveUsageSearch } from '@/modules/admin/usage/utils/usageParams';
import { switchDropsPin } from '@/modules/admin/usage/utils/usagePin';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { FieldError } from '@/shared/components/ui/field';
import { usePanelStore } from '@/shared/stores/usePanelStore';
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
      <AdminPageTitle>{text.title}</AdminPageTitle>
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
              <AdminFigures>
                <SkeletonList count={6} className="h-[94px] rounded-lg" />
              </AdminFigures>
            </output>
          ) : (
            <UsageTiles totals={totals} tab={params.metric} />
          ))}
      </section>
      {params.metric === 'runs' ? (
        <UsageRunsView params={params} onPin={pin} />
      ) : (
        <UsageModelsView
          params={params}
          onPin={pin}
          onOpenRuns={() => change({ metric: 'runs', pinned: undefined })}
        />
      )}
    </div>
  );
};

import { GetAdminOverviewRange } from '@/libs/api/generated/model/getAdminOverviewRange';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { LatestAuditEntries } from '@/modules/admin/overview/components/LatestAuditEntries';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { PageTitle } from '@/modules/admin/shared/components/page/PageTitle';
import { ADMIN_DEFAULT_RANGE } from '@/modules/admin/shared/utils/adminDefaults';
import { Figure } from '@/modules/admin/shared/components/figures/Figure';
import { Figures } from '@/modules/admin/shared/components/figures/Figures';
import { OverviewHero } from '@/modules/admin/overview/components/OverviewHero';
import { OverviewSkeleton } from '@/modules/admin/shared/components/page/OverviewSkeleton';
import type { OverviewFigureId } from '@/modules/admin/overview/types/types';
import { overviewFigures } from '@/modules/admin/overview/utils/overviewKpis';
import { OVERVIEW_FIGURES } from '@/modules/admin/overview/utils/overviewSearch';
import { overviewQueryOptions } from '@/modules/admin/overview/utils/overviewQueryOptions';
import { resources } from '@/resources';
import { ErrorState } from '@/shared/components/ErrorState';
import { cn } from '@/shared/utils/cn';

const route = getRouteApi('/_app/admin/');
const text = resources.admin.overview;
const rangeOptions = Object.values(GetAdminOverviewRange).map((value) => ({ value, label: value }));

export const OverviewPage = () => {
  const { range = ADMIN_DEFAULT_RANGE, figure = OVERVIEW_FIGURES[0] } = route.useSearch();
  const navigate = route.useNavigate();
  const { data, isPending, error, isPlaceholderData, refetch } = useQuery(
    overviewQueryOptions(range),
  );
  const figures = data ? overviewFigures(data) : [];
  const selected = figures.find(({ id }) => id === figure);

  const select = (next: OverviewFigureId) =>
    void navigate({ search: (previous) => ({ ...previous, figure: next }) });

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PageTitle
        actions={
          <SegmentedControl
            label={text.rangeLabel}
            value={range}
            options={rangeOptions}
            onChange={(next) =>
              void navigate({ search: (previous) => ({ ...previous, range: next }) })
            }
          />
        }
      >
        {text.title}
      </PageTitle>
      {error && !data && (
        <ErrorState title={text.loadFailed} error={error} onRetry={() => void refetch()} />
      )}
      {isPending && (
        <output aria-label={text.loading} className="px-4 pt-1.5 sm:px-6">
          <OverviewSkeleton />
        </output>
      )}
      {data && selected && (
        <section
          aria-label={text.tilesLabel}
          aria-busy={isPlaceholderData}
          className={cn(
            'flex flex-col gap-4.5 px-4 pt-1.5 transition-opacity sm:px-6',
            isPlaceholderData && 'opacity-60',
          )}
        >
          <OverviewHero figure={selected} overview={data} />
          <Figures>
            {figures.map(({ id, value, delta }) => (
              <Figure
                key={id}
                label={text.tiles[id]}
                value={value}
                delta={delta}
                active={id === selected.id}
                onSelect={() => select(id)}
              />
            ))}
          </Figures>
        </section>
      )}
      <LatestAuditEntries />
    </div>
  );
};

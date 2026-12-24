import { GetAdminOverviewRange } from '@/libs/api/generated/model/getAdminOverviewRange';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { LatestAuditEntries } from '@/modules/admin/overview/components/LatestAuditEntries';
import { AdminSegmented } from '@/modules/admin/shared/components/AdminSegmented';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { ADMIN_DEFAULT_RANGE } from '@/modules/admin/shared/utils/adminDefaults';
import { AdminTilesSkeleton } from '@/modules/admin/shared/components/AdminTilesSkeleton';
import { OverviewTile } from '@/modules/admin/overview/components/OverviewTile';
import { overviewTiles } from '@/modules/admin/overview/utils/overviewKpis';
import { overviewQueryOptions } from '@/modules/admin/overview/utils/overviewQueryOptions';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const route = getRouteApi('/_app/admin/');
const text = resources.admin.overview;
const rangeOptions = Object.values(GetAdminOverviewRange).map((value) => ({ value, label: value }));

export const OverviewPage = () => {
  const { range = ADMIN_DEFAULT_RANGE } = route.useSearch();
  const navigate = route.useNavigate();
  const { data, isPending, isError, isPlaceholderData } = useQuery(overviewQueryOptions(range));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <AdminPageTitle
        actions={
          <AdminSegmented
            label={text.rangeLabel}
            value={range}
            options={rangeOptions}
            onChange={(next) => void navigate({ search: { range: next } })}
          />
        }
      >
        {text.title}
      </AdminPageTitle>
      {isError && <p className="px-5 text-base text-muted-foreground">{text.loadFailed}</p>}
      {isPending && (
        <output aria-label={text.loading} className="px-5">
          <AdminTilesSkeleton />
        </output>
      )}
      {data && (
        <section
          aria-label={text.tilesLabel}
          aria-busy={isPlaceholderData}
          className={cn(
            'grid grid-cols-1 gap-2.5 px-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3',
            isPlaceholderData && 'opacity-60',
          )}
        >
          {overviewTiles(data).map((tile) => (
            <OverviewTile
              key={tile.id}
              label={text.tiles[tile.id]}
              range={range}
              value={tile.value}
              delta={tile.delta}
              series={tile.series}
            />
          ))}
        </section>
      )}
      <LatestAuditEntries />
    </div>
  );
};

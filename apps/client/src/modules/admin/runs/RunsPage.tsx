import { getRouteApi } from '@tanstack/react-router';
import { AdminDataTable } from '@/modules/admin/shared/components/AdminDataTable';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { RunFilters } from '@/modules/admin/runs/components/RunFilters';
import { useAdminTableSearch } from '@/modules/admin/shared/hooks/useAdminTableSearch';
import { useUrlSelection } from '@/modules/admin/shared/hooks/useUrlSelection';
import { runColumns } from '@/modules/admin/runs/utils/runColumns';
import { runQueryOptions } from '@/modules/admin/runs/utils/runQueryOptions';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { RunsSearch } from '@/modules/admin/runs/types/types';
import { resources } from '@/resources';

const route = getRouteApi('/_app/admin/runs');
const text = resources.admin.runs;

export const RunsPage = () => {
  // A new filter starts again from the first page; the open Run stays open.
  const { search, change, paging } = useAdminTableSearch(adminRoute<RunsSearch>(route));
  const { select } = useUrlSelection(adminRoute<RunsSearch>(route));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageTitle>{text.title}</AdminPageTitle>
      <RunFilters search={search} onChange={change} />
      <AdminDataTable
        label={text.title}
        columns={runColumns}
        search={search}
        queryOptions={runQueryOptions}
        getRowId={(run) => run.id}
        selectedId={search.selected}
        onSelect={(run) => select(run.id)}
        {...paging}
        empty={
          <>
            <p className="text-sm">{text.empty}</p>
            <p className="mt-2 text-xs text-muted-foreground">{text.emptyHint}</p>
          </>
        }
        errorMessage={text.loadFailed}
      />
    </div>
  );
};

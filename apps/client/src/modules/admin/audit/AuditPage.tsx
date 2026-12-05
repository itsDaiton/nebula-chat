import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { AdminDataTable } from '@/modules/admin/shared/components/AdminDataTable';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { AuditDetail } from '@/modules/admin/audit/components/AuditDetail';
import { AuditFilters } from '@/modules/admin/audit/components/AuditFilters';
import { useAdminTableSearch } from '@/modules/admin/shared/hooks/useAdminTableSearch';
import { useAdminSelection } from '@/modules/admin/shared/hooks/useAdminSelection';
import { auditColumns } from '@/modules/admin/audit/utils/auditColumns';
import { auditQueryOptions } from '@/modules/admin/audit/utils/auditQueryOptions';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { AuditSearch } from '@/modules/admin/audit/types/types';
import { resources } from '@/resources';

const route = getRouteApi('/_app/admin/audit');
const text = resources.admin.audit;

export const AuditPage = () => {
  const { selectedId, select, clear } = useAdminSelection('/admin/audit');
  // A new filter starts again from the newest entry, and closes the open one.
  const { search, change, paging } = useAdminTableSearch(adminRoute<AuditSearch>(route), clear);

  const { data } = useQuery(auditQueryOptions(search));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageTitle>
        {text.title}
        {data?.total !== undefined && (
          <span className="ml-3 font-mono text-xs font-normal text-muted-foreground">
            {text.count(data.total)}
          </span>
        )}
      </AdminPageTitle>
      <AuditFilters search={search} onChange={change} />
      <AdminDataTable
        label={text.title}
        columns={auditColumns}
        search={search}
        queryOptions={auditQueryOptions}
        getRowId={(entry) => entry.id}
        selectedId={selectedId}
        onSelect={(entry) => select(entry.id, entry.action, <AuditDetail entry={entry} />)}
        {...paging}
        onPrevious={() => {
          clear();
          paging.onPrevious();
        }}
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

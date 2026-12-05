import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useRouter } from '@tanstack/react-router';
import { AdminDataTable } from '@/modules/admin/shared/components/AdminDataTable';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { AuditDetail } from '@/modules/admin/audit/components/AuditDetail';
import { AuditFilters } from '@/modules/admin/audit/components/AuditFilters';
import { useAdminSelection } from '@/modules/admin/shared/hooks/useAdminSelection';
import { auditColumns } from '@/modules/admin/audit/utils/auditColumns';
import { auditQueryOptions } from '@/modules/admin/audit/utils/auditQueryOptions';
import type { AuditSearch } from '@/modules/admin/audit/types/types';
import { resources } from '@/resources';

const route = getRouteApi('/_app/admin/audit');
const text = resources.admin.audit;

export const AuditPage = () => {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const router = useRouter();
  const { selectedId, select, clear } = useAdminSelection('/admin/audit');

  // A new filter starts again from the newest entry.
  const change = (patch: Partial<AuditSearch>) => {
    clear();
    void navigate({ search: (previous) => ({ ...previous, ...patch, cursor: undefined }) });
  };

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
        onNext={(cursor) => {
          clear();
          void navigate({ search: (previous) => ({ ...previous, cursor }) });
        }}
        canPrevious={Boolean(search.cursor)}
        // Each page is a history entry, so going back is the previous page; a pasted link has none, so it starts over.
        onPrevious={() => {
          clear();
          if (router.history.canGoBack()) router.history.back();
          else change({});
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

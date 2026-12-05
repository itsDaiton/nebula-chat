import { getRouteApi } from '@tanstack/react-router';
import { AdminDataTable } from '@/modules/admin/shared/components/AdminDataTable';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { SessionFilters } from '@/modules/admin/sessions/components/SessionFilters';
import { useAdminTableSearch } from '@/modules/admin/shared/hooks/useAdminTableSearch';
import { sessionColumns } from '@/modules/admin/sessions/utils/sessionColumns';
import { sessionQueryOptions } from '@/modules/admin/sessions/utils/sessionQueryOptions';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { SessionsSearch } from '@/modules/admin/sessions/types/types';
import { resources } from '@/resources';

const route = getRouteApi('/_app/admin/sessions');
const text = resources.admin.sessions;

export const SessionsPage = () => {
  // A new search or filter starts again from the first page.
  const { search, change, paging } = useAdminTableSearch(adminRoute<SessionsSearch>(route));
  const navigate = route.useNavigate();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageTitle>{text.title}</AdminPageTitle>
      <SessionFilters search={search} onChange={change} />
      <AdminDataTable
        label={text.title}
        columns={sessionColumns}
        search={search}
        queryOptions={sessionQueryOptions}
        getRowId={(session) => session.id}
        // The transcript carries the table's search, so going back lands on the same page of the same filters.
        onSelect={(session) =>
          void navigate({
            to: '/admin/sessions/$sessionId',
            params: { sessionId: session.id },
            search: (previous) => previous,
          })
        }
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

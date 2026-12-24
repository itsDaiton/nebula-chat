import { getRouteApi } from '@tanstack/react-router';
import { UsersIcon } from 'lucide-react';
import { AdminDataTable } from '@/modules/admin/shared/components/AdminDataTable';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { UserFilters } from '@/modules/admin/users/components/UserFilters';
import { UserPhoneRow } from '@/modules/admin/users/components/UserPhoneRow';
import { useAdminTableSearch } from '@/modules/admin/shared/hooks/useAdminTableSearch';
import { useUrlSelection } from '@/modules/admin/shared/hooks/useUrlSelection';
import { userColumns } from '@/modules/admin/users/utils/userColumns';
import { userQueryOptions } from '@/modules/admin/users/utils/userQueryOptions';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { UsersSearch } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';

const route = getRouteApi('/_app/admin/users');
const text = resources.admin.users;

export const UsersPage = () => {
  // A new search, filter or sort starts again from the first page; the open User stays open.
  const { search, change, paging } = useAdminTableSearch(adminRoute<UsersSearch>(route));
  const { select } = useUrlSelection(adminRoute<UsersSearch>(route));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageTitle>{text.title}</AdminPageTitle>
      <UserFilters search={search} onChange={change} />
      <AdminDataTable
        icon={UsersIcon}
        text={text}
        columns={userColumns}
        renderPhoneRow={(user) => <UserPhoneRow user={user} />}
        search={search}
        queryOptions={userQueryOptions}
        selectedId={search.selected}
        onSelect={select}
        paging={paging}
      />
    </div>
  );
};

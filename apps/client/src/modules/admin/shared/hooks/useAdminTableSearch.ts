import { useCursorPaging } from '@/modules/admin/shared/hooks/useCursorPaging';
import type { AdminRouteApi } from '@/modules/admin/shared/types/types';

/** A table page's search in the URL: `change` restarts from the first page, `paging` feeds `AdminDataTable`. */
export const useAdminTableSearch = <TSearch extends { cursor?: string }>(
  route: AdminRouteApi<TSearch>,
  // Runs before every navigation, for state tied to the page being shown (the Audit log's open entry).
  onNavigate?: () => void,
) => {
  const search = route.useSearch();
  const navigate = route.useNavigate();

  const go = (update: (previous: TSearch) => TSearch, replace = false) => {
    onNavigate?.();
    void navigate({ search: update, replace });
  };
  const change = (patch: Partial<TSearch>, replace = false) =>
    go((previous) => ({ ...previous, ...patch, cursor: undefined }), replace);
  const paging = useCursorPaging({
    cursor: search.cursor,
    onCursor: (cursor) => go((previous) => ({ ...previous, cursor })),
    onRestart: () => change({}),
  });

  return { search, change, paging };
};

import { useCursorPaging } from '@/modules/admin/shared/hooks/useCursorPaging';
import type { AdminRouteApi } from '@/modules/admin/shared/types/types';

/** A table page's search in the URL: `change` restarts from the first page, `paging` feeds `AdminDataTable`. */
export const useAdminTableSearch = <TSearch extends { cursor?: string }>(
  route: AdminRouteApi<TSearch>,
  // A page whose open row must not outlive a filter or page change (the Audit log) sets this false.
  { keepsSelection = true }: { keepsSelection?: boolean } = {},
) => {
  const search = route.useSearch();
  const navigate = route.useNavigate();

  const go = (update: (previous: TSearch) => TSearch, replace = false) => {
    void navigate({
      search: (previous) => {
        const next = update(previous);
        return keepsSelection ? next : { ...next, selected: undefined };
      },
      replace,
    });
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

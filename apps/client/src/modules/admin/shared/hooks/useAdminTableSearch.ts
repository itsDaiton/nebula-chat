import { useRouter } from '@tanstack/react-router';
import type { AdminTableRoute, AdminTableSearch } from '@/modules/admin/shared/types/types';
import { usePanelStore } from '@/shared/stores/usePanelStore';

/** A table page's URL state: the search, a change that restarts paging, row selection and Previous/Next. */
export const useAdminTableSearch = <TSearch extends AdminTableSearch>(
  route: AdminTableRoute<TSearch>,
  // A table whose open row is read from the page shown drops it when the page changes.
  { keepsSelection = true } = {},
) => {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const router = useRouter();

  // A new search, filter or sort starts again from the first page; the open row stays open.
  const change = (patch: Partial<TSearch>, replace = false) =>
    void navigate({
      search: (previous) => ({
        ...previous,
        ...patch,
        cursor: undefined,
        ...(keepsSelection ? {} : { selected: undefined }),
      }),
      replace,
    });

  return {
    search,
    change,
    // Replaced, so Previous still goes back a page rather than to the row opened before.
    select: (id: string) => {
      void navigate({ search: (previous) => ({ ...previous, selected: id }), replace: true });
      usePanelStore.getState().openRight();
    },
    paging: {
      canPrevious: Boolean(search.cursor),
      onNext: (cursor: string) =>
        void navigate({
          search: (previous) => ({
            ...previous,
            cursor,
            ...(keepsSelection ? {} : { selected: undefined }),
          }),
        }),
      // Each page is a history entry, so Previous goes back one; a pasted link has none, so it starts over.
      onPrevious: () => {
        if (router.history.canGoBack()) router.history.back();
        else change({});
      },
    },
  };
};

import type { AdminRouteApi } from '@/modules/admin/shared/types/types';
import { usePanelStore } from '@/shared/stores/usePanelStore';

/** A row opened in the right panel through `selected` in the URL, so a link opens the same detail. */
export const useUrlSelection = <TSearch extends { selected?: string }>(
  route: AdminRouteApi<TSearch>,
) => {
  const navigate = route.useNavigate();

  return {
    // Replaced, so Previous still goes back a page rather than to the row opened before.
    select: (id: string) => {
      void navigate({ search: (previous) => ({ ...previous, selected: id }), replace: true });
      usePanelStore.getState().openRight();
    },
    clear: () =>
      void navigate({
        search: (previous) => ({ ...previous, selected: undefined }),
        replace: true,
      }),
  };
};

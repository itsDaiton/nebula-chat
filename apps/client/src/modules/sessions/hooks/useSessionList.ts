import { ListSessionsArchived } from '@/libs/api/generated/model/listSessionsArchived';
import { useListSessionsInfinite } from '@/libs/api/generated/sessions/sessions';
import { paginationConfig } from '@/shared/config/paginationConfig';

/** The caller's Sessions, newest first, a page at a time; `archived` lists the archived ones instead. */
export const useSessionList = ({ archived = false }: { archived?: boolean } = {}) => {
  const { data, isPending, isFetchingNextPage, error, hasNextPage, fetchNextPage } =
    useListSessionsInfinite(
      {
        ...(archived && { archived: ListSessionsArchived.true }),
        limit: paginationConfig.defaultLimit,
      },
      {
        query: {
          initialPageParam: undefined,
          getNextPageParam: (lastPage) =>
            lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
          select: (result) => result.pages.flatMap((page) => page.sessions),
          // Settings shows the archived list's failure itself; the sidebar's goes to the global toast.
          meta: { inlineError: archived },
        },
      },
    );

  return {
    sessions: data ?? [],
    isLoading: isPending,
    isLoadingMore: isFetchingNextPage,
    error,
    hasMore: hasNextPage,
    loadMore: () => void fetchNextPage(),
  };
};

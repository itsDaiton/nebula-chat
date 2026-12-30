import type { QueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { invalidateChanged, resync } from '@/modules/live/utils/liveInvalidations';
import { openLiveChannel } from '@/modules/live/utils/openLiveChannel';

/** Holds this tab's Live channel open while an auth session exists; another User gets a new one, with their own cookie. */
export const useLiveChannel = (queryClient: QueryClient) => {
  const userId = useAuth().user?.id;

  useSyncExternalStore(
    useCallback(() => {
      if (userId === undefined) return () => undefined;
      return openLiveChannel({
        onEvent: (event) => invalidateChanged(queryClient, event),
        onReopen: () => resync(queryClient),
      });
    }, [queryClient, userId]),
    () => null,
  );
};

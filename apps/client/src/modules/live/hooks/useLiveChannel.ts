import type { QueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { invalidateChanged, resync } from '@/modules/live/utils/liveInvalidations';
import { openLiveChannel } from '@/modules/live/utils/openLiveChannel';

/** Holds this tab's Live channel open while an auth session exists; a new sign-in gets a new one, even the same User's after a revoke. */
export const useLiveChannel = (queryClient: QueryClient) => {
  const authSessionId = useAuth().session?.session.id;

  useSyncExternalStore(
    useCallback(() => {
      if (authSessionId === undefined) return () => undefined;
      return openLiveChannel({
        onEvent: (event) => invalidateChanged(queryClient, event),
        onReopen: () => resync(queryClient),
      });
    }, [queryClient, authSessionId]),
    () => null,
  );
};

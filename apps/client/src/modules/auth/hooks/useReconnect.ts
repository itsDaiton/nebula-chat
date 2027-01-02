import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reconnect } from '@/modules/auth/utils/session/reconnect';
import { sessionBootstrapOptions } from '@/modules/auth/utils/session/bootstrap';

/** Whether the chat is open without a session because none could be had, and the way to try again. */
export const useReconnect = () => {
  const queryClient = useQueryClient();
  // Only watches: the route guard and `retry` are what ask for a session.
  const session = useQuery({ ...sessionBootstrapOptions, enabled: false });
  const { mutate, isPending } = useMutation({
    mutationFn: () => reconnect(queryClient),
    // Whoever offers the retry still shows the failure it is for.
    meta: { inlineError: true },
  });

  return {
    // Not `isError`, which a new try clears: the place would flicker.
    hasNoSession: session.data === undefined && session.errorUpdateCount > 0,
    retry: () => mutate(),
    isRetrying: isPending || (session.isFetching && session.errorUpdateCount > 0),
  };
};

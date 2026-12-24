import { useMutation } from '@tanstack/react-query';
import type { FailedSession, RetryableQuery } from '@/modules/chat/types/types';

/** Refetches the failed reads of a Session, holding the error on screen until they settle: a refetch clears the query's own. */
export const useSessionRetry = (sessionId: string | undefined, queries: RetryableQuery[]) => {
  const { mutate, isPending, variables } = useMutation<unknown, Error, FailedSession>({
    mutationFn: () =>
      Promise.all(queries.filter(({ isError }) => isError).map(({ refetch }) => refetch())),
  });
  // Another Session may open while the refetch of this one still runs.
  const isRetrying = isPending && variables.sessionId === sessionId;
  const error = isRetrying
    ? variables.error
    : (queries.find((query) => query.error)?.error ?? null);

  return {
    error,
    isRetrying,
    retry: () => {
      if (error) mutate({ sessionId, error });
    },
  };
};

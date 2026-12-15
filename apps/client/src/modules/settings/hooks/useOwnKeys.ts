import { useQueryClient } from '@tanstack/react-query';
import { OwnKeyStatus } from '@/libs/api/generated/model/ownKeyStatus';
import { getListOwnKeysQueryKey, useListOwnKeys } from '@/libs/api/generated/own-keys/own-keys';

const CHECK_INTERVAL_MS = 3_000;

/** The stored Own keys; refetched while one is still being checked by the worker. */
export const useOwnKeys = ({ enabled }: { enabled: boolean }) =>
  useListOwnKeys({
    query: {
      enabled,
      refetchInterval: ({ state }) =>
        state.data?.keys.some((key) => key.status === OwnKeyStatus.pending)
          ? CHECK_INTERVAL_MS
          : false,
      meta: { inlineError: true },
    },
  });

/** Options for saving or removing a key: the form shows the error, and the list refreshes on success. */
export const useOwnKeyMutationOptions = () => {
  const queryClient = useQueryClient();
  return {
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListOwnKeysQueryKey() }),
      meta: { inlineError: true },
    },
  };
};

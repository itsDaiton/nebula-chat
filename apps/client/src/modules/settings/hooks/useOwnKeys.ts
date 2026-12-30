import { useQueryClient } from '@tanstack/react-query';
import { getListOwnKeysQueryKey, useListOwnKeys } from '@/libs/api/generated/own-keys/own-keys';
import type { OwnKeysOptions } from '@/modules/settings/types/types';

/** The stored Own keys; the Live channel refreshes them once the worker has checked one. */
export const useOwnKeys = ({ enabled = true }: OwnKeysOptions = {}) =>
  useListOwnKeys({
    query: {
      enabled,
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

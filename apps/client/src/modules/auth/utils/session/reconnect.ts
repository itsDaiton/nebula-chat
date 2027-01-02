import type { QueryClient } from '@tanstack/react-query';
import { sessionBootstrapOptions } from '@/modules/auth/utils/session/bootstrap';

/** Tries for a session again when there is none, then reloads what failed; rejects while none can be had. */
export const reconnect = async (queryClient: QueryClient) => {
  await queryClient.query(sessionBootstrapOptions);
  await queryClient.refetchQueries({
    type: 'active',
    predicate: ({ state }) => state.status === 'error',
  });
};

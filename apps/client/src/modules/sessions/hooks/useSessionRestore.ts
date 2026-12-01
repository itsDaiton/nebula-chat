import { useQueryClient } from '@tanstack/react-query';
import { useRestoreSession } from '@/libs/api/generated/sessions/sessions';
import { invalidateSession } from '@/modules/chat/streaming/invalidations';

/** Restores an archived Session; the left panel's lists and the Session itself refetch. The caller says "restored". */
export const useSessionRestore = () => {
  const queryClient = useQueryClient();

  return useRestoreSession({
    mutation: {
      onSettled: (_session, _error, { sessionId }) => invalidateSession(queryClient, sessionId),
    },
  });
};

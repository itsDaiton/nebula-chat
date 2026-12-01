import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useRenameSession } from '@/libs/api/generated/sessions/sessions';
import { invalidateSession } from '@/modules/chat/streaming/invalidations';
import { resources } from '@/resources';

/** Renames a Session; the header and the left panel's list refetch, and a failure leaves the old title showing. */
export const useSessionRename = () => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useRenameSession({
    mutation: {
      // The failure is toasted here with the rename wording, not by the global handler.
      meta: { inlineError: true },
      onError: () => toast.error(resources.sessions.rename.failed),
      onSettled: (_session, _error, { sessionId }) => invalidateSession(queryClient, sessionId),
    },
  });

  const rename = (sessionId: string, title: string) => mutate({ sessionId, data: { title } });

  return { rename, isPending };
};

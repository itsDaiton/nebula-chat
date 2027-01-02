import type { QueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { toast } from 'sonner';
import { holdRequestsUntil } from '@/libs/auth/utils/sessionGate';
import { SessionError } from '@/modules/auth/components/session/SessionError';
import { SessionOutlet } from '@/modules/auth/components/session/SessionOutlet';
import { SessionPending } from '@/modules/auth/components/session/SessionPending';
import { reconnect } from '@/modules/auth/utils/session/reconnect';
import { sessionBootstrapOptions } from '@/modules/auth/utils/session/bootstrap';
import { resources } from '@/resources';
import { modelCatalogQueryOptions } from '@/shared/hooks/useModelCatalog';

// The message is the id, as in `createQueryClient`: one toast, however many requests were waiting on the same attempt.
const toastNoSession =
  (queryClient: QueryClient) =>
  ({ message }: Error) =>
    toast.error(resources.errors.title, {
      id: message,
      description: message,
      action: {
        label: resources.common.retry,
        onClick: () => void reconnect(queryClient).catch(toastNoSession(queryClient)),
      },
    });

// The session guard: every API route 401s without a session, so requests wait until one exists (a Guest is minted
// when there is none), and so does every page but the chat. Pathless, so it adds no segment to any URL.
export const Route = createFileRoute('/_app')({
  beforeLoad: ({ context: { queryClient }, matches }) => {
    // Asked for before requests are held: a returning User's cookie serves it while the session resolves. A refused
    // try (a visitor, a sleeping API) is repeated at once, since that one is held like the rest.
    void queryClient.query({ ...modelCatalogQueryOptions(), retryDelay: 0 }).catch(() => undefined);
    const ensureSession = () => queryClient.query(sessionBootstrapOptions);
    holdRequestsUntil(ensureSession);

    const isChat = matches.some(({ routeId }) => routeId === '/_app/_chat');
    if (!isChat) return ensureSession();
    void ensureSession().catch(toastNoSession(queryClient));
    return undefined;
  },
  // Show the spinner at once, as the old gate did, rather than after TanStack's default 1s.
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: SessionPending,
  errorComponent: SessionError,
  component: SessionOutlet,
});

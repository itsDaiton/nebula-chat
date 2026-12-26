import { createFileRoute } from '@tanstack/react-router';
import { holdRequestsUntil } from '@/libs/auth/utils/sessionGate';
import { SessionError } from '@/modules/auth/components/SessionError';
import { SessionOutlet } from '@/modules/auth/components/SessionOutlet';
import { SessionPending } from '@/modules/auth/components/SessionPending';
import { sessionBootstrapOptions } from '@/modules/auth/utils/sessionBootstrap';
import { modelCatalogQueryOptions } from '@/shared/hooks/useModelCatalog';

// The session guard: every API route 401s without a session, so requests wait until one exists (a Guest is minted
// when there is none), and so does every page but the chat. Pathless, so it adds no segment to any URL.
export const Route = createFileRoute('/_app')({
  beforeLoad: ({ context: { queryClient }, matches }) => {
    // Asked for before requests are held: a returning User's cookie serves it while the session resolves. A refused
    // try (a visitor, a sleeping API) is repeated at once, since that one is held like the rest.
    void queryClient.prefetchQuery({ ...modelCatalogQueryOptions(), retryDelay: 0 });
    const ensureSession = () => queryClient.fetchQuery(sessionBootstrapOptions);
    holdRequestsUntil(ensureSession);

    const isChat = matches.some(({ routeId }) => routeId === '/_app/_chat');
    if (!isChat) return ensureSession();
    void queryClient.prefetchQuery(sessionBootstrapOptions);
    return undefined;
  },
  // Show the spinner at once, as the old gate did, rather than after TanStack's default 1s.
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: SessionPending,
  errorComponent: SessionError,
  component: SessionOutlet,
});

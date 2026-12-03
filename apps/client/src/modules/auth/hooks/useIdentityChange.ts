import { hashKey, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { SESSION_BOOTSTRAP_KEY } from '@/modules/auth/utils/sessionBootstrap';
import { resetForIdentityChange } from '@/modules/auth/utils/identityReset';

/** Drops the previous user's server state and returns to the chat root, or to the CLI code a sign-in was for. */
export const useIdentityChange = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { device } = useSearch({ strict: false });
  const bootstrapHash = hashKey(SESSION_BOOTSTRAP_KEY);

  return () => {
    // Removed, not reset: nothing refetches as the old user, and claimed sessions load fresh.
    queryClient.removeQueries({ predicate: (query) => query.queryHash !== bootstrapHash });
    resetForIdentityChange();
    void navigate(device ? { to: '/device', search: { user_code: device } } : { to: '/' });
  };
};

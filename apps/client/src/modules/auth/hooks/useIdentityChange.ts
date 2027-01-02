import { hashKey, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { authQueryKeys } from '@/libs/auth/utils/queryKeys';
import { resetForIdentityChange } from '@/modules/auth/utils/session/identityReset';

/** Drops the previous user's server state and returns to the chat root, or to the CLI code a sign-in was for. */
export const useIdentityChange = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { device } = useSearch({ strict: false });
  const bootstrapHash = hashKey(authQueryKeys.sessionBootstrap);

  return () => {
    // Removed, not reset: nothing refetches as the old user, and claimed sessions load fresh.
    queryClient.removeQueries({ predicate: (query) => query.queryHash !== bootstrapHash });
    resetForIdentityChange();
    void navigate(device ? { to: '/device', search: { user_code: device } } : { to: '/' });
  };
};

import { useQueryClient } from '@tanstack/react-query';
import { useIdentityChange } from '@/modules/auth/hooks/useIdentityChange';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';

/** Once the auth session is gone (signed out, revoked or deleted): the route guard re-mints a Guest, the app returns to chat. */
export const useAfterSignOut = () => {
  const queryClient = useQueryClient();
  const onIdentityChange = useIdentityChange();

  return () => {
    // Invalidated first: `SessionOutlet` unmounts the app, and every request waits for the new Guest.
    void queryClient.invalidateQueries({ queryKey: authQueryKeys.sessionBootstrap });
    onIdentityChange();
  };
};

import { queryOptions } from '@tanstack/react-query';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { ensureSession } from '@/libs/auth/utils/ensureSession';

/** Establishes a session once per page load; the session itself is read through useAuth. */
export const sessionBootstrapOptions = queryOptions({
  queryKey: authQueryKeys.sessionBootstrap,
  // Caches no session data (react-query rejects undefined), so better-auth's store stays the one source.
  queryFn: () => ensureSession().then(() => null),
  staleTime: Infinity,
  gcTime: Infinity,
});

import { isAppError } from '@nebula-chat/errors';
import { queryOptions } from '@tanstack/react-query';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { ensureSession } from '@/libs/auth/utils/ensureSession';

// About two minutes of tries: a sleeping free-plan API takes about one to wake, and may refuse requests until then.
const WAKE_RETRIES = 43;

/** Establishes a session once per page load; the session itself is read through useAuth. */
export const sessionBootstrapOptions = queryOptions({
  queryKey: authQueryKeys.sessionBootstrap,
  // Caches no session data (react-query rejects undefined), so better-auth's store stays the one source.
  queryFn: () => ensureSession().then(() => null),
  retry: (failures, error) =>
    failures < (isAppError(error) && error.code === 'Unavailable' ? WAKE_RETRIES : 1),
  retryDelay: (failures) => Math.min(250 * 2 ** failures, 3_000),
  // `SessionError` shows a failure in place; the chat, which has no such screen, is told by the guard.
  meta: { inlineError: true },
  staleTime: Infinity,
  gcTime: Infinity,
});

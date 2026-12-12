import { authClient } from '@/libs/auth/client';
import { notifySessionChanged } from '@/libs/auth/utils/notifySessionChanged';

/**
 * Re-reads the session past better-auth's cookie cache, which would otherwise keep showing a
 * user change made outside better-auth (a Profile image) for minutes, then updates `useAuth`.
 */
export const refreshSessionPastCache = async () => {
  await authClient.getSession({ query: { disableCookieCache: true } });
  notifySessionChanged();
};

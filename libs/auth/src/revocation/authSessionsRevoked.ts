import { APIError } from 'better-auth/api';
import { AUTH_PATHS } from '../betterAuthInternals';

/** Hears that every auth session of a User was just revoked, for what outlives one (an open socket). It must not throw. */
export type OnAuthSessionsRevoked = (userId: string) => void;

/** The slice of better-auth's after-hook context the notifier reads. */
export type RevokeSessionsHookContext = {
  path: string;
  context: { returned?: unknown; session: { user: { id: string } } | null };
};

/** After Sign out everywhere, which the client asks better-auth for directly, tells the consumer whose auth sessions are gone. */
export const notifyAfterRevokeSessions = (
  { path, context }: RevokeSessionsHookContext,
  onAuthSessionsRevoked: OnAuthSessionsRevoked,
): void => {
  if (path !== AUTH_PATHS.revokeSessions || context.returned instanceof APIError) return;
  if (context.session) onAuthSessionsRevoked(context.session.user.id);
};

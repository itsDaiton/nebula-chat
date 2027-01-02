import { createAuthMiddleware } from 'better-auth/api';
import { notifyAfterRevokeSessions } from '../revocation/sessions';
import type { OnAuthSessionsRevoked } from '../revocation/sessions';
import { markTwoFactorVerifiedSession } from '../twoFactor';

/** The one after hook: each step picks out its own paths. */
export const createAfterHook = (onAuthSessionsRevoked: OnAuthSessionsRevoked) =>
  createAuthMiddleware(async (ctx) => {
    await markTwoFactorVerifiedSession(ctx);
    notifyAfterRevokeSessions(ctx, onAuthSessionsRevoked);
  });

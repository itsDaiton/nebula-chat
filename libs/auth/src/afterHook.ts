import { createAuthMiddleware } from 'better-auth/api';
import { notifyAfterRevokeSessions } from './revocation/authSessionsRevoked';
import type { OnAuthSessionsRevoked } from './revocation/authSessionsRevoked';
import { markTwoFactorVerifiedSession } from './twoFactorSession';

/** The one after hook: each step picks out its own paths. */
export const createAfterHook = (onAuthSessionsRevoked: OnAuthSessionsRevoked) =>
  createAuthMiddleware(async (ctx) => {
    await markTwoFactorVerifiedSession(ctx);
    notifyAfterRevokeSessions(ctx, onAuthSessionsRevoked);
  });

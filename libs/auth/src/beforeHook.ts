import { APIError, createAuthMiddleware } from 'better-auth/api';
import type { DbClient } from '@nebula-chat/db';
import {
  PENDING_DELETION_SIGN_UP_CODE,
  PENDING_DELETION_MESSAGES,
  findPendingUserByEmail,
} from './accountDeletion/pendingDeletion';
import { startPendingDeletion } from './accountDeletion/startPendingDeletion';
import { AUTH_PATHS } from './betterAuthInternals';
import type { HookContext } from './betterAuthInternals';
import type { OnAuthSessionsRevoked } from './revocation/authSessionsRevoked';
import { guardChangePassword, guardResetPassword } from './passwords/passwordHooks';

const refuseSignUpOfPendingEmail = async (db: DbClient, ctx: HookContext) => {
  const email = (ctx.body as { email?: string } | undefined)?.email;
  if (email && (await findPendingUserByEmail(db, email))) {
    throw APIError.from('CONFLICT', {
      code: PENDING_DELETION_SIGN_UP_CODE,
      message: PENDING_DELETION_MESSAGES[PENDING_DELETION_SIGN_UP_CODE],
    });
  }
};

/**
 * The one before hook: require the password on /delete-user, refuse an unchanged one on /change-password, and a
 * breached or unchanged one before /reset-password consumes the token. A path no case names passes untouched.
 */
export const createBeforeHook = (db: DbClient, onAuthSessionsRevoked: OnAuthSessionsRevoked) =>
  createAuthMiddleware(async (ctx) => {
    // `ctx.path` is the endpoint's own, however the URL spelled it; a server `auth.api.*` call carries no request.
    if (ctx.request && ctx.path.startsWith('/admin/')) throw new APIError('NOT_FOUND');
    switch (ctx.path) {
      case '/delete-user':
        return startPendingDeletion(db, ctx, onAuthSessionsRevoked);
      case AUTH_PATHS.signUpEmail:
        return refuseSignUpOfPendingEmail(db, ctx);
      case '/change-password':
        return guardChangePassword(ctx);
      case '/reset-password':
        return guardResetPassword(ctx);
    }
  });

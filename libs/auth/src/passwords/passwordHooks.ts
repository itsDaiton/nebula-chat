import { APIError } from 'better-auth/api';
import { isPasswordCompromised } from 'better-auth/plugins';
import { findCredentialAccount } from '../betterAuthInternals';
import type { HookContext } from '../betterAuthInternals';
import {
  PASSWORD_REJECTION_MESSAGES,
  findChangePasswordRejection,
  findPasswordRejection,
} from './passwordRejection';
import type { ChangePasswordAttempt, PasswordRejection } from './passwordRejection';

/** The rejection as better-auth's own errors look: its code and message, with a 400. */
const toRejectionError = (rejection: PasswordRejection) =>
  APIError.from('BAD_REQUEST', {
    code: rejection,
    message: PASSWORD_REJECTION_MESSAGES[rejection],
  });

/** `/change-password`: refuse a new password equal to the current one. */
export const guardChangePassword = (ctx: HookContext) => {
  const rejection = findChangePasswordRejection(
    (ctx.body as ChangePasswordAttempt | undefined) ?? {},
  );
  if (rejection) throw toRejectionError(rejection);
};

/** `/reset-password`: refuse a breached or unchanged password before the token is consumed. */
export const guardResetPassword = async (ctx: HookContext) => {
  const body = ctx.body as { token?: string; newPassword?: string } | undefined;
  const token = body?.token ?? (ctx.query?.['token'] as string | undefined);
  if (!token || !body?.newPassword) return;

  const { internalAdapter, password } = ctx.context;
  const rejection = await findPasswordRejection(
    { token, newPassword: body.newPassword },
    {
      findResetToken: async (resetToken) => {
        const record = await internalAdapter.findVerificationValue(`reset-password:${resetToken}`);
        return record && { userId: record.value, expiresAt: record.expiresAt };
      },
      findPasswordHash: async (userId) =>
        (await findCredentialAccount(internalAdapter, userId))?.password ?? null,
      verifyPassword: (hash, candidate) => password.verify({ hash, password: candidate }),
      isPasswordCompromised,
    },
  );
  if (rejection) throw toRejectionError(rejection);
};

import { AUTH_ERROR_CODES } from '@nebula-chat/contracts';

/** Why a new password is refused, on a Password reset or a Password change; the codes the client maps to field errors. */
export type PasswordRejection =
  typeof AUTH_ERROR_CODES.passwordCompromised | typeof AUTH_ERROR_CODES.passwordReused;

export const PASSWORD_REJECTION_MESSAGES: Record<PasswordRejection, string> = {
  [AUTH_ERROR_CODES.passwordCompromised]:
    'The password you entered has been compromised. Please choose a different password.',
  [AUTH_ERROR_CODES.passwordReused]: 'Choose a password different from your current one.',
};

/** A stored reset token; Redis returns the expiry as a JSON string. */
type ResetToken = { userId: string; expiresAt: Date | string };

/** What the guard reads, injected so it runs without a better-auth instance. */
export type ResetPasswordChecks = {
  findResetToken: (token: string) => Promise<ResetToken | null>;
  /** The user's current credential password hash, or null when they have none. */
  findPasswordHash: (userId: string) => Promise<string | null>;
  verifyPassword: (hash: string, password: string) => Promise<boolean>;
  isPasswordCompromised: (password: string) => Promise<boolean>;
  now?: () => Date;
};

/**
 * Why `newPassword` must be refused, or null. better-auth consumes the token before it
 * hashes (and breach-checks) the password, so a refusal there burns the link; this runs first.
 */
export const findPasswordRejection = async (
  { token, newPassword }: { token: string; newPassword: string },
  checks: ResetPasswordChecks,
): Promise<PasswordRejection | null> => {
  const resetToken = await checks.findResetToken(token);
  const now = checks.now?.() ?? new Date();
  // An unknown or expired token is better-auth's to reject, as INVALID_TOKEN.
  if (!resetToken || new Date(resetToken.expiresAt) <= now) return null;

  if (await checks.isPasswordCompromised(newPassword)) return AUTH_ERROR_CODES.passwordCompromised;

  const hash = await checks.findPasswordHash(resetToken.userId);
  if (hash && (await checks.verifyPassword(hash, newPassword)))
    return AUTH_ERROR_CODES.passwordReused;

  return null;
};

/** A `/change-password` body as it arrives, before better-auth validates it. */
export type ChangePasswordAttempt = { currentPassword?: string; newPassword?: string };

/**
 * Why a Password change's new password must be refused, or null. The request carries the
 * current password, which better-auth verifies anyway, so a plain comparison is enough.
 */
export const findChangePasswordRejection = ({
  currentPassword,
  newPassword,
}: ChangePasswordAttempt): PasswordRejection | null => {
  // A missing field is better-auth's own validation error.
  if (!currentPassword || !newPassword) return null;
  return newPassword === currentPassword ? AUTH_ERROR_CODES.passwordReused : null;
};

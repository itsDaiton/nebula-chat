// The error codes `@nebula-chat/auth` adds to better-auth's own; the client and CLI decide on them.
export const AUTH_ERROR_CODES = {
  /** Sign-in refused because the User is in Pending deletion; the body carries the Purge date and restore token. */
  accountPendingDeletion: 'ACCOUNT_PENDING_DELETION',
  /** Sign-up refused because the email belongs to a User in Pending deletion. */
  emailPendingDeletion: 'EMAIL_PENDING_DELETION',
  invalidRestoreToken: 'INVALID_RESTORE_TOKEN',
  passwordCompromised: 'PASSWORD_COMPROMISED',
  passwordReused: 'PASSWORD_REUSED',
  passwordRequired: 'PASSWORD_REQUIRED',
  /** A CLI sign-in needs an Admin to approve it. */
  adminRequired: 'ADMIN_REQUIRED',
  /** A CLI sign-in needs the approving Admin's auth session to have passed two-factor authentication. */
  twoFactorRequired: 'TWO_FACTOR_REQUIRED',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

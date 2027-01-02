import type { createAuthMiddleware } from 'better-auth/api';

/** better-auth's before/after hook context; the lib does not export the type. */
export type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/** The endpoint paths our hooks match; better-auth spells them only inside its own routers. */
export const AUTH_PATHS = {
  signInEmail: '/sign-in/email',
  signUpEmail: '/sign-up/email',
  deviceToken: '/device/token',
  revokeSessions: '/revoke-sessions',
  twoFactorVerify: ['/two-factor/verify-totp', '/two-factor/verify-backup-code'],
} as const;

/** The two-factor plugin's cookie names, which it does not export. */
export const AUTH_COOKIE_NAMES = {
  twoFactor: 'two_factor',
  trustDevice: 'trust_device',
} as const;

type CredentialAccountLookup = {
  findAccounts: (userId: string) => Promise<{ providerId: string; password?: string | null }[]>;
};

/** The User's email-and-password account, or undefined when they only sign in with a provider. */
export const findCredentialAccount = async (adapter: CredentialAccountLookup, userId: string) =>
  (await adapter.findAccounts(userId)).find(({ providerId }) => providerId === 'credential');

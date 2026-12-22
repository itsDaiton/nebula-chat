import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http, type HttpHandler, type JsonBodyType } from 'msw';
import { expect } from 'vitest';
import { authClient } from '@/libs/auth/client';
import { notifySessionChanged } from '@/libs/auth/utils/notifySessionChanged';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { API_ROUTE } from '@/test/api';
import { server } from '@/test/msw';

/** A better-auth `get-session` body: a Guest, unverified, with no plugin fields unless overridden. */
export const aSession = ({
  isAnonymous = true,
  emailVerified = false,
  image = null,
  role,
  twoFactorEnabled,
  twoFactorVerified,
}: {
  isAnonymous?: boolean;
  emailVerified?: boolean;
  image?: string | null;
  role?: string;
  twoFactorEnabled?: boolean;
  /** Whether this auth session passed a second factor; the admin gate reads it. */
  twoFactorVerified?: boolean;
} = {}) => ({
  session: {
    id: 'session-1',
    userId: 'user-1',
    token: 'token-1',
    expiresAt: '2099-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...(twoFactorVerified !== undefined && { twoFactorVerified }),
  },
  user: {
    id: 'user-1',
    name: isAnonymous ? 'Anonymous' : 'Ada',
    email: isAnonymous ? 'temp@anonymous.local' : 'ada@example.com',
    emailVerified,
    image,
    isAnonymous,
    ...(role !== undefined && { role }),
    ...(twoFactorEnabled !== undefined && { twoFactorEnabled }),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
});

type SessionBody = ReturnType<typeof aSession> | null;

type SessionOptions = Parameters<typeof aSession>[0];

type OnRequest = (request: Request) => void | Promise<void>;

/** Answers `get-session` with `body`, or with what `body` returns for each request. */
export const mockGetSession = (
  body: SessionBody | ((request: Request) => SessionBody),
): HttpHandler =>
  http.get(API_ROUTE.authSession, ({ request }) =>
    HttpResponse.json(typeof body === 'function' ? body(request) : body),
  );

/** Answers a POST to `route` with `body`, calling `onRequest` first. */
const mockAuthPost =
  (route: string, body: JsonBodyType) =>
  (onRequest: OnRequest = () => {}): HttpHandler =>
    http.post(route, async ({ request }) => {
      await onRequest(request);
      return HttpResponse.json(body);
    });

/** Mints a Guest on `sign-in/anonymous`, calling `onRequest` first. */
export const mockAnonymousSignIn = mockAuthPost(API_ROUTE.authSignInAnonymous, {
  token: 'token-1',
  user: aSession().user,
});

/** Signs in a Registered user on `sign-in/email`, calling `onRequest` first. */
export const mockEmailSignIn = mockAuthPost(API_ROUTE.authSignInEmail, {
  redirect: false,
  token: 'token-1',
  user: aSession({ isAnonymous: false }).user,
});

/** Answers `sign-in/email` the way the two-factor plugin does for a User with 2FA: no session, a code to ask for. */
export const mockTwoFactorSignIn = ({ canTrustDevice = true } = {}): HttpHandler =>
  mockAuthPost(API_ROUTE.authSignInEmail, {
    twoFactorRedirect: true,
    twoFactorMethods: ['totp'],
    canTrustDevice,
  })();

/** Signs a challenged User in with a backup code on `two-factor/verify-backup-code`. */
export const mockBackupCodeVerify = mockAuthPost(API_ROUTE.authTwoFactorVerifyBackupCode, {
  token: 'token-1',
  user: aSession({ isAnonymous: false, twoFactorEnabled: true }).user,
});

/** Trades a Pending-deletion restore token for a session on `restore-account`. */
export const mockRestoreAccount = mockAuthPost(API_ROUTE.authRestoreAccount, { success: true });

/** Registers a user on `sign-up/email`, calling `onRequest` first. */
export const mockEmailSignUp = mockAuthPost(API_ROUTE.authSignUpEmail, {
  token: 'token-1',
  user: aSession({ isAnonymous: false }).user,
});

/** Stands in for the provider's consent screen: a hash change, the one navigation jsdom performs. */
export const providerConsentUrl = () => new URL('#provider-consent', window.location.href).href;

/** Starts a social sign-in on `sign-in/social`, calling `onRequest` first; the client then redirects. */
export const mockSocialSignIn = (onRequest: OnRequest = () => {}): HttpHandler =>
  http.post(API_ROUTE.authSignInSocial, async ({ request }) => {
    await onRequest(request);
    return HttpResponse.json({ url: providerConsentUrl(), redirect: true });
  });

/** A device code as the Admin reviewing it reads it on `device`: pending, from the CLI, ten minutes left. */
export const aDeviceRequest = (overrides: Record<string, unknown> = {}) => ({
  user_code: 'WDJB-MJHT',
  status: 'pending',
  client_id: 'nebula-cli',
  scope: null,
  expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  ...overrides,
});

/** Answers the `device` read with `body`, calling `onRequest` first. */
export const mockDeviceRequest = (
  body: JsonBodyType = aDeviceRequest(),
  onRequest: OnRequest = () => {},
): HttpHandler =>
  http.get(API_ROUTE.authDevice, async ({ request }) => {
    await onRequest(request);
    return HttpResponse.json(body);
  });

/** Approves a device code on `device/approve`, calling `onRequest` first. */
export const mockDeviceApprove = mockAuthPost(API_ROUTE.authDeviceApprove, { success: true });

/** Denies a device code on `device/deny`, calling `onRequest` first. */
export const mockDeviceDeny = mockAuthPost(API_ROUTE.authDeviceDeny, { success: true });

/** Ends the session on `sign-out`, calling `onRequest` first. */
export const mockSignOut = mockAuthPost(API_ROUTE.authSignOut, { success: true });

/** Accepts a `request-password-reset`; better-auth answers the same whether or not the email exists. */
export const mockRequestPasswordReset = mockAuthPost(API_ROUTE.authRequestPasswordReset, {
  status: true,
});

/** Sets the new password on `reset-password`. */
export const mockResetPassword = mockAuthPost(API_ROUTE.authResetPassword, { status: true });

/** Changes a Registered user's password on `change-password`; revoking other sessions issues a new token. */
export const mockChangePassword = mockAuthPost(API_ROUTE.authChangePassword, {
  token: 'token-2',
  user: aSession({ isAnonymous: false }).user,
});

/** Saves the signed-in user's profile fields (their name) on `update-user`. */
export const mockUpdateUser = mockAuthPost(API_ROUTE.authUpdateUser, { status: true });

/** Revokes every auth session of the user, this one included, on `revoke-sessions`. */
export const mockRevokeSessions = mockAuthPost(API_ROUTE.authRevokeSessions, { status: true });

/** Deletes the signed-in user on `delete-user`. */
export const mockDeleteUser = mockAuthPost(API_ROUTE.authDeleteUser, {
  success: true,
  message: 'User deleted',
});

export const TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
export const BACKUP_CODES = ['aaaa-1111', 'bbbb-2222'];

/** Starts two-factor setup on `two-factor/enable`: the TOTP URI to scan and the backup codes. */
export const mockTwoFactorEnable = mockAuthPost(API_ROUTE.authTwoFactorEnable, {
  method: 'totp',
  totpURI: `otpauth://totp/Nebula%20Chat:ada%40example.com?secret=${TOTP_SECRET}&issuer=Nebula%20Chat`,
  backupCodes: BACKUP_CODES,
});

/** Confirms a code on `two-factor/verify-totp`. */
export const mockTwoFactorVerify = mockAuthPost(API_ROUTE.authTwoFactorVerifyTotp, {
  token: 'token-1',
  user: aSession({ isAnonymous: false, twoFactorEnabled: true }).user,
});

/** Turns two-factor off on `two-factor/disable`. */
export const mockTwoFactorDisable = mockAuthPost(API_ROUTE.authTwoFactorDisable, { status: true });

/** Replaces the backup codes on `two-factor/generate-backup-codes`. */
export const mockBackupCodes = mockAuthPost(API_ROUTE.authTwoFactorBackupCodes, {
  status: true,
  backupCodes: ['cccc-3333', 'dddd-4444'],
});

/** Lists the user's linked accounts by provider (`credential` is the email/password one). */
export const mockListAccounts = (
  providers: string[],
  updatedAt: () => string = () => '2026-01-01T00:00:00.000Z',
): HttpHandler =>
  http.get(API_ROUTE.authListAccounts, () =>
    HttpResponse.json(
      providers.map((providerId, index) => ({
        id: `account-${index}`,
        providerId,
        accountId: 'user-1',
        userId: 'user-1',
        scopes: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: updatedAt(),
      })),
    ),
  );

/** Resends the verification email on `send-verification-email`. */
export const mockSendVerificationEmail = mockAuthPost(API_ROUTE.authSendVerificationEmail, {
  status: true,
});

/** Puts better-auth's session store back to loading, as on a first visit; it outlives a test. */
export const resetSession = () =>
  authClient.$store.atoms.session!.set({
    data: null,
    error: null,
    isPending: true,
    isRefetching: false,
  });

/** Refetches the session the way better-auth's own auth calls do; its store outlives a test. */
export const refreshSession = () => act(() => notifySessionChanged());

/** Serves `aSession(options)` and waits until better-auth's singleton session store holds it. */
export const holdSession = async (options: SessionOptions) => {
  const body = aSession(options);
  const { isAnonymous, emailVerified, image } = body.user;
  server.use(mockGetSession(body));
  const { result } = renderHook(() => useAuth());
  refreshSession();
  await waitFor(() =>
    expect(result.current.user).toMatchObject({ isAnonymous, emailVerified, image }),
  );
};

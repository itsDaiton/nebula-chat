import { AUTH_ERROR_CODES } from '@nebula-chat/contracts';
import { AuthRequestError } from '@/modules/auth/utils/AuthRequestError';
import type { DeviceRefusal, DeviceReviewer } from '@/modules/device/types/types';

const SERVER_REFUSALS: Partial<Record<string, DeviceRefusal>> = {
  [AUTH_ERROR_CODES.adminRequired]: 'adminRequired',
  [AUTH_ERROR_CODES.twoFactorRequired]: 'twoFactorRequired',
};

/** Why this auth session cannot approve, as the client reads it; the server holds the same line. */
export const sessionRefusal = (auth: DeviceReviewer): DeviceRefusal | undefined => {
  if (!auth.isAdmin || !auth.user?.emailVerified) return 'adminRequired';
  if (!auth.hasTwoFactor || !auth.isTwoFactorVerified) return 'twoFactorRequired';
  return undefined;
};

/** The server's refusal behind a failed device request, when the client's session was stale. */
export const serverRefusal = (error: unknown): DeviceRefusal | undefined =>
  error instanceof AuthRequestError ? SERVER_REFUSALS[error.authCode ?? ''] : undefined;

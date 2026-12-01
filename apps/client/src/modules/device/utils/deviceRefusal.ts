import { AUTH_ERROR_CODES } from '@nebula-chat/contracts';
import type { AdminRequirement } from '@/modules/auth/types/types';
import { AuthRequestError } from '@/modules/auth/utils/AuthRequestError';
import type { DeviceRefusal } from '@/modules/device/types/types';

const SERVER_REFUSALS: Partial<Record<string, DeviceRefusal>> = {
  [AUTH_ERROR_CODES.adminRequired]: 'adminRequired',
  [AUTH_ERROR_CODES.twoFactorRequired]: 'twoFactorRequired',
};

/** Why this auth session cannot approve, as the client reads it; the server holds the same line. */
export const sessionRefusal = (requirement: AdminRequirement | null): DeviceRefusal | undefined => {
  if (requirement === 'admin') return 'adminRequired';
  return requirement ? 'twoFactorRequired' : undefined;
};

/** The server's refusal behind a failed device request, when the client's session was stale. */
export const serverRefusal = (error: unknown): DeviceRefusal | undefined =>
  error instanceof AuthRequestError ? SERVER_REFUSALS[error.authCode ?? ''] : undefined;

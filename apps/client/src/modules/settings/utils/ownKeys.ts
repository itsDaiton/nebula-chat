import { resources } from '@/resources';
import { messageForCode } from '@/modules/settings/utils/messageForCode';

const { errors } = resources.settings.ownKeys;

/** What to tell the user about a failed save. */
export const ownKeyErrorMessage = (error: Error): string =>
  messageForCode(
    error,
    { TooManyRequests: errors.rateLimited, Forbidden: errors.forbidden },
    errors.failed,
  );

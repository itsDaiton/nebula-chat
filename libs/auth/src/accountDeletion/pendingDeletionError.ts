import { APIError } from 'better-auth/api';
import { PENDING_DELETION_CODE, PENDING_DELETION_MESSAGES } from './pendingDeletion';

/** The refusal a User in Pending deletion gets instead of a session; the restore token is added when one was minted. */
export const pendingDeletionError = (purgeDate: string, restoreToken?: string) =>
  new APIError('FORBIDDEN', {
    code: PENDING_DELETION_CODE,
    message: PENDING_DELETION_MESSAGES[PENDING_DELETION_CODE],
    purgeDate,
    ...(restoreToken && { restoreToken }),
  });

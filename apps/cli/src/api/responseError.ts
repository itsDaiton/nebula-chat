import { AuthError, CliError, UsageError } from '@cli/errors';

// better-auth's `/api/auth/*` answers `{ message }`, not our envelope, so this reads the field, not the envelope.
const bodyMessage = (data: unknown) =>
  typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
    ? data.message
    : undefined;

/** The error to exit with for a response the command did not expect to succeed with. */
export const responseError = ({ status, data }: { status: number; data: unknown }): CliError => {
  const message = bodyMessage(data);
  const detail = `The server answered ${status}${message === undefined ? '' : `: ${message}`}`;
  if (status === 400) return new UsageError(detail);
  if (status === 401 || status === 403) return new AuthError(detail);
  return new CliError(detail);
};

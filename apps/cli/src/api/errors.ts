import {
  ERROR_MESSAGE,
  parseErrorEnvelope,
  type ErrorCode,
  type ErrorEnvelope,
} from '@nebula-chat/errors';
import { z } from 'zod';
import type { CliProfile } from '@cli/config/config';
import { AuthError, CliError, UsageError } from '@cli/errors';

type Response = { status: number; data: unknown };

// better-auth's `/api/auth/*` answers `{ message }`, not our envelope.
const authMessageSchema = z.object({ message: z.string() });

const messageOf = (data: unknown) =>
  parseErrorEnvelope(data)?.message ?? authMessageSchema.safeParse(data).data?.message;

// A framework's unknown-route 404 shares the `NotFound` code with a resource's own, and only its fixed message tells them apart.
const isResourceNotFound = (envelope: ErrorEnvelope) =>
  envelope.error === 'NotFound' && envelope.message !== ERROR_MESSAGE.NotFound;

/** The error to exit with for a response the command did not expect to succeed with. */
export const responseError = (response: Response): CliError => {
  const { status, data } = response;
  const message = messageOf(data);
  const suffix = message === undefined ? '' : `: ${message}`;
  const detail = `The server answered ${status}${suffix}`;
  if (status === 400) return new UsageError(detail);
  if (status === 401 || status === 403) return new AuthError(detail);
  return new CliError(detail);
};

/**
 * An operator route answers 404 to a wrong, missing or unconfigured token alike, so the message names both causes.
 * `refused` lists the codes whose own message the operator should read instead.
 */
export const operatorError = (
  response: Response,
  profile: CliProfile,
  refused: readonly ErrorCode[] = [],
): CliError => {
  const envelope = parseErrorEnvelope(response.data);
  if (envelope && (isResourceNotFound(envelope) || refused.includes(envelope.error))) {
    return new CliError(envelope.message);
  }
  if (response.status === 404) {
    return new AuthError(
      `${profile.url} rejected NEBULA_OPERATOR_TOKEN, or has none configured (OPERATOR_TOKEN is unset). Check it matches the server's OPERATOR_TOKEN.`,
    );
  }
  return responseError(response);
};

/** Admin routes: a login that lapsed, an Admin without 2FA, or an account that is not an Admin at all. */
export const adminError = (response: Response): CliError => {
  const envelope = parseErrorEnvelope(response.data);
  if (envelope?.error === 'Unauthorized') {
    return new AuthError('The login is no longer valid. Run `nebula login`.');
  }
  if (envelope?.error === 'TwoFactorRequired') {
    return new AuthError(
      'This Admin has not passed two-factor authentication. Enable 2FA on the account, then run `nebula login` again.',
    );
  }
  if (envelope?.error === 'NotFound') {
    if (isResourceNotFound(envelope)) return new CliError(envelope.message);
    return new AuthError(
      'This account is not an Admin, so it cannot read Users. Run `nebula login` as an Admin.',
    );
  }
  return responseError(response);
};

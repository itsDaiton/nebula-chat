import { ERROR_CODES } from './errorCodes';
import type { ErrorCode } from './errorEnvelope';

/** What the client reads when a framework or schema message is withheld. */
export const ERROR_MESSAGE = Object.fromEntries(
  Object.entries(ERROR_CODES).map(([code, { message }]) => [code, message]),
) as Readonly<Record<ErrorCode, string>>;

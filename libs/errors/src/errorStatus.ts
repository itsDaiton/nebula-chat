import { ERROR_CODES } from './errorCodes';
import { errorCodeSchema } from './errorEnvelope';
import type { ErrorCode } from './errorEnvelope';

/** The HTTP status each code answers with. */
export const ERROR_STATUS = Object.fromEntries(
  Object.entries(ERROR_CODES).map(([code, { status }]) => [code, status]),
) as Readonly<Record<ErrorCode, number>>;

// Status → the first code listed for it, so 400 reads as BadRequest rather
// than Validation, and 403 as Forbidden rather than MessageAllowanceReached.
const CODE_BY_STATUS = new Map<number, ErrorCode>();
for (const code of errorCodeSchema.options) {
  if (!CODE_BY_STATUS.has(ERROR_STATUS[code])) {
    CODE_BY_STATUS.set(ERROR_STATUS[code], code);
  }
}

/**
 * The code for an HTTP status on errors with no code of their own (framework errors): an unmapped 4xx is `BadRequest`, the rest `Internal`.
 */
export const errorCodeForStatus = (status: number): ErrorCode => {
  const code = CODE_BY_STATUS.get(status);
  if (code) {
    return code;
  }
  return status >= 400 && status < 500 ? 'BadRequest' : 'Internal';
};

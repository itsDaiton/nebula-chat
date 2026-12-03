// Envelope: the on-wire error contract (ADR-0011)
export {
  errorEnvelopeSchema,
  errorCodeSchema,
  INTERNAL_ERROR_ENVELOPE,
  isErrorEnvelope,
  parseErrorEnvelope,
} from './errorEnvelope';
export type { ErrorEnvelope, ErrorCode } from './errorEnvelope';

// Every code's status and message, in one table
export { ERROR_CODES, GENERIC_ERROR_MESSAGE } from './errorCodes';

// Codes → HTTP statuses
export { ERROR_STATUS, errorCodeForStatus } from './errorStatus';

// Codes → the fixed message shown when a raw one is withheld
export { ERROR_MESSAGE } from './errorMessages';

// Classified error classes
export {
  AppError,
  isAppError,
  BadRequestError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  MessageAllowanceReachedError,
  SpendAllowanceReachedError,
  InvalidOwnKeyError,
  TwoFactorRequiredError,
  NotFoundError,
  ConflictError,
  LastAdminError,
  NotEligibleForAdminError,
  PayloadTooLargeError,
  TooManyRequestsError,
  ServiceUnavailableError,
  MissingConfigurationError,
} from './appError';

// Classification of anything thrown
export { toErrorEnvelope } from './toErrorEnvelope';

// Everything under a thrown error, cause chain and AggregateError members
export { causeChain } from './causeChain';

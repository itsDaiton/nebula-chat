// Envelope: the on-wire error contract (ADR-0011)
export { errorEnvelopeSchema, INTERNAL_ERROR_ENVELOPE, parseErrorEnvelope } from './envelope';
export type { ErrorEnvelope, ErrorCode } from './envelope';

// Every code's status and message, in one table
export { GENERIC_ERROR_MESSAGE } from './codes';

// Codes → HTTP statuses
export { ERROR_STATUS, errorCodeForStatus } from './status';

// Codes → the fixed message shown when a raw one is withheld
export { ERROR_MESSAGE } from './messages';

// Classified error classes
export {
  AppError,
  isAppError,
  BadRequestError,
  ValidationError,
  InvalidParameterError,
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
  ModelNotAllowedError,
  ModelRetiredError,
  PayloadTooLargeError,
  TooManyRequestsError,
  ServiceUnavailableError,
  MissingConfigurationError,
} from './appError';

// Classification of anything thrown
export { toErrorEnvelope } from './toEnvelope';

// Everything under a thrown error, cause chain and AggregateError members
export { causeChain } from './causeChain';

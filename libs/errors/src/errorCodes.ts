/** What the client is told about any error that is not its own fault. */
export const GENERIC_ERROR_MESSAGE = 'An internal server error occurred';

// The one table a new error code is added to: its HTTP status and the fixed message shown when a raw one is withheld.
// Order matters: a status maps back to the first code listed for it (400 → BadRequest, 403 → Forbidden).
export const ERROR_CODES = {
  BadRequest: { status: 400, message: 'The request could not be processed.' },
  Validation: { status: 400, message: 'The request is invalid.' },
  // A Parameter the Model does not take, or an effort above what a Metered user may use.
  InvalidParameter: { status: 400, message: 'The Model does not accept these Parameters.' },
  Unauthorized: { status: 401, message: 'Authentication is required.' },
  Forbidden: { status: 403, message: 'You do not have access to this resource.' },
  // A Guest has spent their message allowance and must register to continue.
  MessageAllowanceReached: { status: 403, message: 'The message allowance has been reached.' },
  // A verified Registered user has spent this month's Spend allowance on the Operator key.
  SpendAllowanceReached: { status: 403, message: 'The monthly spend allowance has been reached.' },
  // The User's stored Own key is missing, not yet validated, rejected by its provider or unreadable.
  InvalidOwnKey: { status: 403, message: 'Your API key cannot be used. Update it in Settings.' },
  // The Model is Premium and the caller is a Metered user (a Guest or an unverified Registered user).
  ModelNotAllowed: {
    status: 403,
    message: 'This Model is not available to your account.',
  },
  // An Admin whose auth session has not passed two-factor authentication.
  TwoFactorRequired: { status: 403, message: 'Two-factor authentication is required.' },
  NotFound: { status: 404, message: 'The requested resource was not found.' },
  Conflict: {
    status: 409,
    message: 'The request conflicts with the current state of the resource.',
  },
  // Demoting or banning the only Admin left.
  LastAdmin: { status: 409, message: 'The last remaining Admin cannot be changed.' },
  // A Guest, unverified or banned user asked to become an Admin.
  NotEligibleForAdmin: { status: 409, message: 'This user is not eligible to be an Admin.' },
  // The Model is Retired in the catalog: it still labels history but can no longer be chosen or called.
  ModelRetired: {
    status: 410,
    message: 'This Model is retired. Choose another Model to continue.',
  },
  PayloadTooLarge: { status: 413, message: 'The request is too large.' },
  TooManyRequests: { status: 429, message: 'Too many requests. Please try again later.' },
  // A backing service (Redis) did not answer, so the read cannot be served right now.
  Unavailable: { status: 503, message: 'The service is unavailable. Please try again later.' },
  // The escape hatch: anything the server did not classify.
  Internal: { status: 500, message: GENERIC_ERROR_MESSAGE },
} as const satisfies Record<string, { status: number; message: string }>;

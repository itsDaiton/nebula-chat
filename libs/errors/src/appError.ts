import { INTERNAL_ERROR_ENVELOPE } from './errorEnvelope';
import type { ErrorCode, ErrorEnvelope } from './errorEnvelope';
import { ERROR_STATUS } from './errorStatus';

/** A classified error: its code decides its HTTP status and `toEnvelope()` what the client sees; anything else thrown is treated as `Internal`. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  /** `options.cause` keeps the error this one was mapped from; it stays server-side (the logger's `err` serializer shows it, `toEnvelope()` never does). */
  constructor(code: ErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
    this.code = code;
    this.status = ERROR_STATUS[code];
  }

  toEnvelope(): ErrorEnvelope {
    // An Internal error is a server-side fault: its message stays in the logs.
    if (this.code === 'Internal') {
      return INTERNAL_ERROR_ENVELOPE;
    }
    return { success: false, error: this.code, message: this.message };
  }
}

export const isAppError = (value: unknown): value is AppError => value instanceof AppError;

export class BadRequestError extends AppError {
  constructor(message: string) {
    super('BadRequest', message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, options?: ErrorOptions) {
    super('Validation', message, options);
  }
}

/** A Parameter the Model does not take as asked, or an effort above what a Metered user may use (ADR-0041). */
export class InvalidParameterError extends AppError {
  constructor(message: string) {
    super('InvalidParameter', message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super('Unauthorized', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super('Forbidden', message);
  }
}

/** A Guest has spent their message allowance and must register to continue. */
export class MessageAllowanceReachedError extends AppError {
  constructor(limit: number) {
    super(
      'MessageAllowanceReached',
      `Message allowance exceeded: a Guest can send at most ${limit} messages.`,
    );
  }
}

/** A verified Registered user has used up this month's Spend allowance; it resets at the first instant of the next UTC month. */
export class SpendAllowanceReachedError extends AppError {
  constructor(resetsAt: Date) {
    super(
      'SpendAllowanceReached',
      `Monthly spend allowance reached. It resets on ${resetsAt.toISOString()}.`,
    );
  }
}

/** A stored Own key could not serve a Model call; there is never a fallback to the Operator key. */
export class InvalidOwnKeyError extends AppError {
  constructor(provider: string, options?: ErrorOptions) {
    super(
      'InvalidOwnKey',
      `Your ${provider} API key cannot be used. Check or replace it in Settings.`,
      options,
    );
  }
}

/** An Admin whose auth session has not passed two-factor authentication, or who has not enrolled. */
export class TwoFactorRequiredError extends AppError {
  constructor() {
    super('TwoFactorRequired', 'This action requires signing in with two-factor authentication.');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super('NotFound', id ? `${resource} with id "${id}" not found` : `${resource} not found`);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, options?: ErrorOptions) {
    super('Conflict', message, options);
  }
}

/** Demoting or banning the only Admin left would leave no one to administer. */
export class LastAdminError extends AppError {
  constructor() {
    super('LastAdmin', 'The last Admin cannot be demoted or banned.');
  }
}

/** A Guest, an unverified user or a banned user cannot hold the Admin role. */
export class NotEligibleForAdminError extends AppError {
  constructor(message: string) {
    super('NotEligibleForAdmin', message);
  }
}

/** A Metered user sent on a Model the catalog marks Premium. */
export class ModelNotAllowedError extends AppError {
  constructor(model: string) {
    super('ModelNotAllowed', `The Model ${model} is not available to your account.`);
  }
}

/** A send named, or a reply would call, a Model the catalog marks Retired. */
export class ModelRetiredError extends AppError {
  constructor(model: string) {
    super('ModelRetired', `The Model ${model} is retired. Choose another Model to continue.`);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message: string) {
    super('PayloadTooLarge', message);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message: string = 'Too many requests', options?: ErrorOptions) {
    super('TooManyRequests', message, options);
  }
}

/** A backing service such as Redis did not answer; the client can retry later. */
export class ServiceUnavailableError extends AppError {
  constructor(message: string, options?: ErrorOptions) {
    super('Unavailable', message, options);
  }
}

export class MissingConfigurationError extends AppError {
  constructor(configName: string) {
    super('Internal', `${configName} is not configured`);
  }
}

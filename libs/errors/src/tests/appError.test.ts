import { describe, expect, it } from 'vitest';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InvalidParameterError,
  isAppError,
  MessageAllowanceReachedError,
  ModelNotAllowedError,
  ModelRetiredError,
  MissingConfigurationError,
  NotFoundError,
  PayloadTooLargeError,
  TooManyRequestsError,
  ServiceUnavailableError,
  TwoFactorRequiredError,
  LastAdminError,
  NotEligibleForAdminError,
  UnauthorizedError,
  ValidationError,
} from '../appError';
import { GENERIC_ERROR_MESSAGE } from '../errorCodes';
import { errorEnvelopeSchema } from '../errorEnvelope';

describe('AppError', () => {
  it('is named after its class, so logs say what went wrong', () => {
    expect(new NotFoundError('Session').name).toBe('NotFoundError');
  });

  it('keeps the error it was mapped from as its cause', () => {
    const driverError = new Error('duplicate key value violates unique constraint');

    expect(new AppError('Conflict', 'taken', { cause: driverError }).cause).toBe(driverError);
    expect(new ConflictError('taken', { cause: driverError }).cause).toBe(driverError);
    expect(new ValidationError('bad', { cause: driverError }).cause).toBe(driverError);
  });

  it('never puts the cause in the envelope the client sees', () => {
    const err = new ConflictError('taken', { cause: new Error('driver detail') });

    expect(JSON.stringify(err.toEnvelope())).not.toContain('driver detail');
  });

  it('answers with its code and message as the envelope', () => {
    expect(new AppError('Conflict', 'taken').toEnvelope()).toEqual({
      success: false,
      error: 'Conflict',
      message: 'taken',
    });
  });

  it('withholds the message of an Internal error, which is a server-side fault', () => {
    expect(new MissingConfigurationError('OPENAI_API_KEY').toEnvelope()).toEqual({
      success: false,
      error: 'Internal',
      message: GENERIC_ERROR_MESSAGE,
    });
  });
});

describe('NotFoundError', () => {
  it('names the resource when no id is given', () => {
    expect(new NotFoundError('Session').message).toBe('Session not found');
  });

  it('quotes the id when one is given', () => {
    expect(new NotFoundError('Session', 'abc-123').message).toBe(
      'Session with id "abc-123" not found',
    );
  });
});

describe('MessageAllowanceReachedError', () => {
  it('answers 403 and names the allowance it exceeded', () => {
    const err = new MessageAllowanceReachedError(10);

    expect(err.status).toBe(403);
    expect(err.toEnvelope()).toEqual({
      success: false,
      error: 'MessageAllowanceReached',
      message: 'Message allowance exceeded: a Guest can send at most 10 messages.',
    });
  });
});

describe('ModelNotAllowedError', () => {
  it('answers 403 with its own code, so the client can point a Metered user to sign up or verify', () => {
    const err = new ModelNotAllowedError('claude-fable-5-2');

    expect(err.status).toBe(403);
    expect(err.toEnvelope()).toEqual({
      success: false,
      error: 'ModelNotAllowed',
      message: 'The Model claude-fable-5-2 is not available to your account.',
    });
  });
});

describe('ModelRetiredError', () => {
  it('answers 410 with its own code, so the client can ask for another Model', () => {
    const err = new ModelRetiredError('gpt-5');

    expect(err.status).toBe(410);
    expect(err.toEnvelope()).toEqual({
      success: false,
      error: 'ModelRetired',
      message: 'The Model gpt-5 is retired. Choose another Model to continue.',
    });
  });
});

describe('TwoFactorRequiredError', () => {
  it('answers 403 with its own code, so the client can send an Admin to two-factor sign-in', () => {
    const err = new TwoFactorRequiredError();

    expect(err.status).toBe(403);
    expect(err.toEnvelope()).toEqual({
      success: false,
      error: 'TwoFactorRequired',
      message: 'This action requires signing in with two-factor authentication.',
    });
  });
});

describe('the Admin moderation errors', () => {
  it.each([
    [new LastAdminError(), 'LastAdmin', 'The last Admin cannot be demoted or banned.'],
    [
      new NotEligibleForAdminError('A banned user cannot be an Admin.'),
      'NotEligibleForAdmin',
      'A banned user cannot be an Admin.',
    ],
  ])('answers 409 with its own code %#', (err, code, message) => {
    expect(err.status).toBe(409);
    expect(err.toEnvelope()).toEqual({ success: false, error: code, message });
  });
});

describe('the AppError subclasses', () => {
  it.each([
    [new BadRequestError('bad input'), 400, 'BadRequest', 'bad input'],
    [new ValidationError('bad field'), 400, 'Validation', 'bad field'],
    [new InvalidParameterError('no effort'), 400, 'InvalidParameter', 'no effort'],
    [new UnauthorizedError(), 401, 'Unauthorized', 'Unauthorized'],
    [new UnauthorizedError('token expired'), 401, 'Unauthorized', 'token expired'],
    [new ForbiddenError(), 403, 'Forbidden', 'Forbidden'],
    [new ForbiddenError('not yours'), 403, 'Forbidden', 'not yours'],
    [new NotFoundError('Message'), 404, 'NotFound', 'Message not found'],
    [new ConflictError('taken'), 409, 'Conflict', 'taken'],
    [new PayloadTooLargeError('too many tokens'), 413, 'PayloadTooLarge', 'too many tokens'],
    [new TooManyRequestsError(), 429, 'TooManyRequests', 'Too many requests'],
    [new TooManyRequestsError('slow down'), 429, 'TooManyRequests', 'slow down'],
    [new ServiceUnavailableError('Redis is down'), 503, 'Unavailable', 'Redis is down'],
    [
      new MissingConfigurationError('OPENAI_API_KEY'),
      500,
      'Internal',
      'OPENAI_API_KEY is not configured',
    ],
  ])('%s carries the right status, code and message', (err, status, code, message) => {
    expect(err.status).toBe(status);
    expect(err.code).toBe(code);
    expect(err.message).toBe(message);
    expect(err).toBeInstanceOf(AppError);
    expect(errorEnvelopeSchema.safeParse(err.toEnvelope()).success).toBe(true);
  });
});

describe('isAppError', () => {
  it('recognises an AppError and its subclasses', () => {
    expect(isAppError(new AppError('Internal', 'x'))).toBe(true);
    expect(isAppError(new NotFoundError('x'))).toBe(true);
  });

  it.each([new Error('x'), { code: 'NotFound', status: 404, message: 'x' }, null, 'x'])(
    'rejects %j',
    (value) => {
      expect(isAppError(value)).toBe(false);
    },
  );
});

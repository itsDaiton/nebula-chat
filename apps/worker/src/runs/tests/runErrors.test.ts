import { describe, expect, it } from 'vitest';
import { InvalidOwnKeyError, NotFoundError, TooManyRequestsError } from '@nebula-chat/errors';
import { findAppError, isRunFatal } from '@worker/runs/runErrors';

describe('isRunFatal', () => {
  it('is true for an Own key that is invalid or rate limited', () => {
    expect(isRunFatal(new InvalidOwnKeyError('openai'))).toBe(true);
    expect(isRunFatal(new TooManyRequestsError())).toBe(true);
  });

  it('is false for any other failure', () => {
    expect(isRunFatal(new NotFoundError('Run', 'r'))).toBe(false);
    expect(isRunFatal(new Error('boom'))).toBe(false);
    expect(isRunFatal('boom')).toBe(false);
  });
});

describe('findAppError', () => {
  it('finds the error that speaks for itself under a wrapper or an aggregate', () => {
    const own = new InvalidOwnKeyError('openai');

    expect(findAppError(new Error('wrapped', { cause: own }))).toBe(own);
    expect(findAppError(new AggregateError([new Error('x'), own]))).toBe(own);
  });

  it('is undefined when nothing in the chain is an app error', () => {
    expect(findAppError(new Error('plain', { cause: new Error('inner') }))).toBeUndefined();
  });
});

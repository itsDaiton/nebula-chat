import { describe, expect, it } from 'vitest';
import { InvalidOwnKeyError, NotFoundError, TooManyRequestsError } from '@nebula-chat/errors';
import { isRunFatal } from '@worker/runs/runErrors';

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

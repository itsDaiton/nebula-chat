import { describe, expect, it } from 'vitest';
import { isFinalAttempt } from '@worker/jobs/queuedJob';

describe('isFinalAttempt', () => {
  it('is the last try only', () => {
    expect(isFinalAttempt({ data: {}, attemptsMade: 0, opts: { attempts: 3 } })).toBe(false);
    expect(isFinalAttempt({ data: {}, attemptsMade: 1, opts: { attempts: 3 } })).toBe(false);
    expect(isFinalAttempt({ data: {}, attemptsMade: 2, opts: { attempts: 3 } })).toBe(true);
  });

  it('treats a job with no retry settings as its only try', () => {
    expect(isFinalAttempt({ data: {} })).toBe(true);
  });
});

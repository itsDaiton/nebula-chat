import { afterEach, describe, expect, it, vi } from 'vitest';
import { withDeadline } from '@server/utils/time/deadline';

describe('withDeadline', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves with the read when it settles in time', async () => {
    await expect(withDeadline(Promise.resolve('done'), 1_000, 'late')).resolves.toBe('done');
  });

  it("rejects with the read's own error when it fails in time", async () => {
    await expect(withDeadline(Promise.reject(new Error('boom')), 1_000, 'late')).rejects.toThrow(
      'boom',
    );
  });

  it('rejects with the message when the read outlives the deadline', async () => {
    vi.useFakeTimers();
    const outcome = withDeadline(new Promise<never>(() => undefined), 1_000, 'late');
    const assertion = expect(outcome).rejects.toThrow('late');

    await vi.advanceTimersByTimeAsync(1_000);

    await assertion;
  });
});

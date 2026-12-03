import { describe, expect, it } from 'vitest';
import { trackOwnFailure } from '@worker/runs/ownFailure';

describe('trackOwnFailure', () => {
  it('owns the failure its call raised, and rethrows it', async () => {
    const own = trackOwnFailure();
    const failure = new Error('the call failed');

    await expect(own.run(() => Promise.reject(failure))).rejects.toBe(failure);

    expect(own.owns(failure)).toBe(true);
  });

  it('does not own a failure raised around the call', async () => {
    const own = trackOwnFailure();
    await own.run(() => Promise.reject(new Error('the call failed'))).catch(() => undefined);

    expect(own.owns(new Error('the Step could not be recorded'))).toBe(false);
  });

  it('returns what the call returns', async () => {
    await expect(trackOwnFailure().run(async () => 7)).resolves.toBe(7);
  });
});

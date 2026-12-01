import { describe, expect, it } from 'vitest';
import { pendingDeletionError } from '../pendingDeletionError';

describe('pendingDeletionError', () => {
  it('carries the Purge date alone when no restore token was minted', () => {
    const error = pendingDeletionError('2026-01-31T00:00:00.000Z');

    expect(error.statusCode).toBe(403);
    expect(error.body).toMatchObject({ purgeDate: '2026-01-31T00:00:00.000Z' });
    expect(error.body).not.toHaveProperty('restoreToken');
  });

  it('adds the restore token when there is one', () => {
    expect(pendingDeletionError('2026-01-31T00:00:00.000Z', 'tok').body).toMatchObject({
      restoreToken: 'tok',
    });
  });
});

import { describe, expect, it, vi } from 'vitest';
import { findCredentialAccount } from '../betterAuthInternals';

describe('findCredentialAccount', () => {
  it('returns the email-and-password account among the linked ones', async () => {
    const findAccounts = vi.fn(async () => [
      { providerId: 'github' },
      { providerId: 'credential', password: 'hash' },
    ]);

    expect(await findCredentialAccount({ findAccounts }, 'u1')).toEqual({
      providerId: 'credential',
      password: 'hash',
    });
    expect(findAccounts).toHaveBeenCalledWith('u1');
  });

  it('returns undefined for a User who only signs in with a provider', async () => {
    const findAccounts = async () => [{ providerId: 'google' }];

    expect(await findCredentialAccount({ findAccounts }, 'u1')).toBeUndefined();
  });
});

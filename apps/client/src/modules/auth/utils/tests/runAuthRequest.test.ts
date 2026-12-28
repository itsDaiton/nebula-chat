import { describe, expect, it } from 'vitest';
import { runAuthRequest } from '@/modules/auth/utils/runAuthRequest';
import { resources } from '@/resources';

const { errors, validation } = resources.auth;

const refusal = (status: number, code?: string) =>
  runAuthRequest(async () => ({ data: null, error: { status, statusText: '', code } }));

describe('runAuthRequest', () => {
  it.each([
    ['PASSWORD_COMPROMISED', 'password', errors.passwordCompromised],
    ['PASSWORD_TOO_SHORT', 'password', validation.passwordTooShort],
    ['PASSWORD_TOO_LONG', 'password', validation.passwordTooLong],
    ['SOMETHING_NEW', 'root', errors.unknown],
  ])('places %s under the %s field', async (code, field, message) => {
    await expect(refusal(400, code)).rejects.toMatchObject({ field, message });
  });

  it('reads a 429 as too many attempts, whatever its code', async () => {
    await expect(refusal(429, 'PASSWORD_TOO_SHORT')).rejects.toMatchObject({
      field: 'root',
      message: errors.tooManyRequests,
    });
  });
});

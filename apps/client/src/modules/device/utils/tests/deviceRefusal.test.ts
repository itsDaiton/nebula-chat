import { describe, expect, it } from 'vitest';
import { AuthRequestError } from '@/modules/auth/utils/AuthRequestError';
import { serverRefusal, sessionRefusal } from '@/modules/device/utils/deviceRefusal';

const refused = (authCode: string) =>
  new AuthRequestError('Forbidden', 'Not allowed', 'root', authCode);

describe('sessionRefusal', () => {
  it('maps the Admin requirement to the refusal the page shows', () => {
    expect(sessionRefusal('admin')).toBe('adminRequired');
    expect(sessionRefusal('twoFactor')).toBe('twoFactorRequired');
    expect(sessionRefusal('verifySignIn')).toBe('twoFactorRequired');
    expect(sessionRefusal(null)).toBeUndefined();
  });
});

describe('serverRefusal', () => {
  it('reads the refusal from the server code and ignores anything else', () => {
    expect(serverRefusal(refused('ADMIN_REQUIRED'))).toBe('adminRequired');
    expect(serverRefusal(refused('TWO_FACTOR_REQUIRED'))).toBe('twoFactorRequired');
    expect(serverRefusal(refused('OTHER'))).toBeUndefined();
    expect(serverRefusal(new Error('boom'))).toBeUndefined();
  });
});

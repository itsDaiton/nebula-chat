import { describe, expect, it } from 'vitest';
import { manualKey } from '@/modules/settings/utils/totp';

describe('manualKey', () => {
  it('groups the secret in fours', () => {
    expect(manualKey('otpauth://totp/Nebula:me?secret=ABCDEFGHIJ&issuer=Nebula')).toBe(
      'ABCD EFGH IJ',
    );
  });

  it('is empty when the URI carries no secret', () => {
    expect(manualKey('otpauth://totp/Nebula:me')).toBe('');
  });
});

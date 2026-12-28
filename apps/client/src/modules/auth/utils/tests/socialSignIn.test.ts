import { describe, expect, it } from 'vitest';
import { socialCallbackError } from '@/modules/auth/utils/socialSignIn';
import { resources } from '@/resources';

const { errors } = resources.auth.social;

describe('socialCallbackError', () => {
  it.each([
    ['account_not_linked', errors.accountNotLinked],
    ['email_not_found', errors.emailNotFound],
    ['state_not_found', errors.failed],
    [undefined, undefined],
  ])('explains %s', (code, message) => {
    expect(socialCallbackError(code)).toBe(message);
  });
});

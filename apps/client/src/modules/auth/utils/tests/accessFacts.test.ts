import { describe, expect, it } from 'vitest';
import type { AccessFacts } from '@/modules/auth/types/types';
import { accessFacts, adminRequirement, isMetered } from '@/modules/auth/utils/accessFacts';

const session = (user: object, passed?: boolean) => ({
  user,
  session: passed === undefined ? {} : { twoFactorVerified: passed },
});

const admin = { role: 'admin', emailVerified: true, twoFactorEnabled: true };

describe('accessFacts', () => {
  it('has nothing without a session', () => {
    expect(accessFacts(null)).toEqual({
      isGuest: false,
      isRegistered: false,
      isAdmin: false,
      emailVerified: false,
      hasTwoFactor: false,
      isTwoFactorVerified: false,
    });
  });

  it('tells a Guest from a Registered user', () => {
    expect(accessFacts(session({ isAnonymous: true }))).toMatchObject({
      isGuest: true,
      isRegistered: false,
    });
    expect(accessFacts(session({ isAnonymous: false }))).toMatchObject({
      isGuest: false,
      isRegistered: true,
    });
  });

  it('reads the plugin fields off the user and the session', () => {
    expect(accessFacts(session(admin, true))).toMatchObject({
      isAdmin: true,
      emailVerified: true,
      hasTwoFactor: true,
      isTwoFactorVerified: true,
    });
    expect(accessFacts(session({ role: 'user' }))).toMatchObject({ isAdmin: false });
  });
});

describe('isMetered', () => {
  it.each([
    ['a Guest', { isAnonymous: true }, true],
    ['an unverified Registered user', { isAnonymous: false, emailVerified: false }, true],
    ['a verified Registered user', { isAnonymous: false, emailVerified: true }, false],
  ])('answers for %s', (_who, user, expected) => {
    expect(isMetered(accessFacts(session(user)))).toBe(expected);
  });

  it('is false while nobody is known to be signed in', () => {
    expect(isMetered(accessFacts(null))).toBe(false);
  });
});

describe('adminRequirement', () => {
  const facts = (overrides: Partial<AccessFacts> = {}): AccessFacts => ({
    ...accessFacts(session(admin, true)),
    ...overrides,
  });

  it('is none for a verified Admin with 2FA passed on this sign-in', () => {
    expect(adminRequirement(facts())).toBeNull();
  });

  it('names the first thing missing, in the order the server checks', () => {
    expect(adminRequirement(facts({ isAdmin: false }))).toBe('admin');
    expect(adminRequirement(facts({ emailVerified: false }))).toBe('admin');
    expect(adminRequirement(facts({ hasTwoFactor: false, isTwoFactorVerified: false }))).toBe(
      'twoFactor',
    );
    expect(adminRequirement(facts({ isTwoFactorVerified: false }))).toBe('verifySignIn');
  });
});

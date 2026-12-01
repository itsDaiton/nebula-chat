import { describe, expect, it } from 'vitest';
import { findAdminRefusal } from '../adminRefusal';

const ADMIN = {
  user: {
    isAnonymous: false,
    emailVerified: true,
    banned: false,
    role: 'admin',
    twoFactorEnabled: true,
  },
  session: { twoFactorVerified: true },
};

describe('findAdminRefusal', () => {
  it('lets an Admin whose auth session passed two-factor review a code', () => {
    expect(findAdminRefusal(ADMIN)).toBeNull();
  });

  it.each([
    ['a Registered user', { role: 'user' }],
    ['a Guest', { role: 'user', isAnonymous: true }],
    ['an unverified Admin', { emailVerified: false }],
    ['a banned Admin', { banned: true }],
  ])('refuses %s as not an Admin', (_who, user) => {
    expect(findAdminRefusal({ ...ADMIN, user: { ...ADMIN.user, ...user } })).toBe('ADMIN_REQUIRED');
  });

  it('refuses an Admin without two-factor enabled', () => {
    expect(findAdminRefusal({ ...ADMIN, user: { ...ADMIN.user, twoFactorEnabled: false } })).toBe(
      'TWO_FACTOR_REQUIRED',
    );
  });

  it('refuses an Admin whose auth session never passed two-factor', () => {
    expect(findAdminRefusal({ ...ADMIN, session: { twoFactorVerified: false } })).toBe(
      'TWO_FACTOR_REQUIRED',
    );
  });
});

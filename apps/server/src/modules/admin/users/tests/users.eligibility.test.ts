import { describe, expect, it } from 'vitest';
import { adminBlock } from '@server/modules/admin/users/users.eligibility';

const aUser = (overrides: Record<string, unknown> = {}) => ({
  isAnonymous: false,
  emailVerified: true,
  banned: false,
  banExpires: null,
  role: 'user',
  ...overrides,
});

describe('adminBlock', () => {
  it('is undefined for a verified, unbanned Registered user', () => {
    expect(adminBlock(aUser())).toBeUndefined();
  });

  it.each([
    ['a Guest', { isAnonymous: true }, 'guest'],
    ['an unverified user', { emailVerified: false }, 'unverified'],
    ['a banned user', { banned: true }, 'banned'],
    ['someone already an Admin', { role: 'admin' }, 'alreadyAdmin'],
  ])('names the reason for %s', (_who, overrides, block) => {
    expect(adminBlock(aUser(overrides))).toBe(block);
  });

  it('lets a user whose ban has expired through', () => {
    const banExpires = new Date('2020-01-01T00:00:00.000Z');
    expect(adminBlock(aUser({ banned: true, banExpires }))).toBeUndefined();
  });

  it('reports a Guest before an unverified email', () => {
    expect(adminBlock(aUser({ isAnonymous: true, emailVerified: false }))).toBe('guest');
  });
});

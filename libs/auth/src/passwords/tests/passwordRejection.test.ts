import { describe, expect, it, vi } from 'vitest';
import { findChangePasswordRejection, findPasswordRejection } from '../passwordRejection';
import type { ResetPasswordChecks } from '../passwordRejection';

const NOW = new Date('2026-10-04T12:00:00.000Z');
const IN_AN_HOUR = new Date('2026-10-04T13:00:00.000Z');

/** Checks for a live token owned by `user-1`, whose current password is `old-passphrase`. */
const makeChecks = (overrides: Partial<ResetPasswordChecks> = {}): ResetPasswordChecks => ({
  findResetToken: vi.fn().mockResolvedValue({ userId: 'user-1', expiresAt: IN_AN_HOUR }),
  findPasswordHash: vi.fn().mockResolvedValue('hash-of-old-passphrase'),
  verifyPassword: vi.fn(async (_hash: string, password: string) => password === 'old-passphrase'),
  isPasswordCompromised: vi.fn().mockResolvedValue(false),
  now: () => NOW,
  ...overrides,
});

const attempt = (newPassword: string, checks: ResetPasswordChecks) =>
  findPasswordRejection({ token: 'token-1', newPassword }, checks);

describe('findPasswordRejection', () => {
  it('accepts a fresh password on a live token', async () => {
    expect(await attempt('a-brand-new-passphrase', makeChecks())).toBeNull();
  });

  it('refuses the current password', async () => {
    expect(await attempt('old-passphrase', makeChecks())).toBe('PASSWORD_REUSED');
  });

  it('refuses a password found in a data breach', async () => {
    const checks = makeChecks({ isPasswordCompromised: vi.fn().mockResolvedValue(true) });

    expect(await attempt('a-brand-new-passphrase', checks)).toBe('PASSWORD_COMPROMISED');
  });

  it("refuses reuse of the token owner's password, not another user's", async () => {
    const checks = makeChecks({
      findPasswordHash: vi.fn(async (userId: string) => `hash-of-${userId}`),
      verifyPassword: vi.fn(async (hash: string) => hash === 'hash-of-user-1'),
    });

    expect(await attempt('whatever-passphrase', checks)).toBe('PASSWORD_REUSED');
  });

  it.each([
    ['an unknown token', null],
    ['an expired token', { userId: 'user-1', expiresAt: new Date('2026-10-04T11:59:59.000Z') }],
    // Redis hands the record back as JSON, so the expiry arrives as a string.
    [
      'an expired token read from JSON',
      { userId: 'user-1', expiresAt: '2026-10-04T11:00:00.000Z' },
    ],
  ])(
    "leaves %s to better-auth's own INVALID_TOKEN, without checking the password",
    async (_case, token) => {
      const checks = makeChecks({ findResetToken: vi.fn().mockResolvedValue(token) });

      expect(await attempt('old-passphrase', checks)).toBeNull();
      expect(checks.isPasswordCompromised).not.toHaveBeenCalled();
      expect(checks.verifyPassword).not.toHaveBeenCalled();
    },
  );

  it('skips the reuse check for an account with no password yet', async () => {
    const checks = makeChecks({ findPasswordHash: vi.fn().mockResolvedValue(null) });

    expect(await attempt('old-passphrase', checks)).toBeNull();
    expect(checks.verifyPassword).not.toHaveBeenCalled();
  });
});

describe('findChangePasswordRejection', () => {
  it('refuses a new password equal to the current one', () => {
    expect(
      findChangePasswordRejection({
        currentPassword: 'old-passphrase',
        newPassword: 'old-passphrase',
      }),
    ).toBe('PASSWORD_REUSED');
  });

  it('accepts a different new password', () => {
    expect(
      findChangePasswordRejection({
        currentPassword: 'old-passphrase',
        newPassword: 'a-brand-new-passphrase',
      }),
    ).toBeNull();
  });

  it.each([
    ['the current password', { newPassword: 'old-passphrase' }],
    ['the new password', { currentPassword: 'old-passphrase' }],
    ['both passwords', {}],
  ])("leaves a request missing %s to better-auth's own validation", (_case, body) => {
    expect(findChangePasswordRejection(body)).toBeNull();
  });
});

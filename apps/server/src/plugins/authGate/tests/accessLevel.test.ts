import { describe, expect, it } from 'vitest';
import { ACCESS_LEVELS, accessErrors, isAccessLevel } from '@server/plugins/authGate/accessLevel';

describe('accessErrors', () => {
  it.each([
    ['public', []],
    ['user', [401, 500]],
    ['registered', [401, 500]],
    ['verified', [401, 403, 500]],
    ['admin', [401, 403, 500]],
    ['operator', [404, 500]],
  ] as const)('gives the %s level its statuses', (level, statuses) => {
    expect(Object.keys(accessErrors(level)).map(Number)).toEqual(statuses);
  });

  it('builds a new response object on every call, so no two routes share one', () => {
    expect(accessErrors('admin')[401]).not.toBe(accessErrors('admin')[401]);
  });
});

describe('accessErrors descriptions', () => {
  const describe_ = (level: Parameters<typeof accessErrors>[0]) =>
    Object.fromEntries(
      Object.entries(accessErrors(level)).map(([status, response]) => [
        status,
        response.description,
      ]),
    );

  // The spec text clients and the dashboard read, so a wording change shows up here.
  it('keeps the wording the spec has always carried', () => {
    expect(describe_('user')).toEqual({ 401: 'No auth session', 500: 'Internal server error' });
    expect(describe_('admin')).toEqual({
      401: 'Not signed in',
      403: 'An Admin short of two-factor (`TwoFactorRequired`); a signed-in non-Admin gets the unknown-route 404',
      500: 'Internal server error',
    });
    expect(describe_('operator')).toEqual({
      404: 'Missing, wrong or unset operator token',
      500: 'Internal server error',
    });
  });
});

describe('isAccessLevel', () => {
  it('accepts every level and nothing else', () => {
    expect(ACCESS_LEVELS.every(isAccessLevel)).toBe(true);
    expect(isAccessLevel('root')).toBe(false);
    expect(isAccessLevel(undefined)).toBe(false);
  });
});

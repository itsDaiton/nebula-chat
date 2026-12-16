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
});

describe('isAccessLevel', () => {
  it('accepts every level and nothing else', () => {
    expect(ACCESS_LEVELS.every(isAccessLevel)).toBe(true);
    expect(isAccessLevel('root')).toBe(false);
    expect(isAccessLevel(undefined)).toBe(false);
  });
});

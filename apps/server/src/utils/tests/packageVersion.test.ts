import { describe, expect, it } from 'vitest';
import { readPackageVersion } from '@server/utils/packageVersion';

describe('readPackageVersion', () => {
  it('reads the version of a package.json, relative to the server directory', () => {
    expect(readPackageVersion('package.json')).toMatch(/^\d+\.\d+\.\d+/);
    expect(readPackageVersion('../../openapi/package.json')).toMatch(/^\d+\.\d+\.\d+/);
  });
});

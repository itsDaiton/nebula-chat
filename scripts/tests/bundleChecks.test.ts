import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findUnbundleable } from '../bundleChecks.ts';

test('a package that uses its own path is reported once, by name', () => {
  const problems = findUnbundleable(
    [
      { packageName: 'reader', source: "readFileSync(join(__dirname, 'data.json'))" },
      { packageName: 'reader', source: 'const here = import.meta.url' },
      { packageName: 'plain', source: 'const my__dirname = 1' },
    ],
    [],
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? '', /^reader uses its own path/);
});

test('a bundled package that OpenTelemetry patches is reported, one outside the bundle is not', () => {
  const problems = findUnbundleable(
    [{ packageName: 'mysql2', source: '' }],
    [
      { name: 'mysql2', supportedVersions: ['>=1.4.2 <4'] },
      { name: 'pg', supportedVersions: ['>=8.0.3 <9'] },
    ],
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? '', /^mysql2 is patched by OpenTelemetry/);
});

test('a reviewed package passes until OpenTelemetry supports other versions of it', () => {
  const files = [{ packageName: 'openai', source: '' }];
  assert.deepEqual(
    findUnbundleable(files, [{ name: 'openai', supportedVersions: ['>=4.19.0 <7'] }]),
    [],
  );
  assert.equal(
    findUnbundleable(files, [{ name: 'openai', supportedVersions: ['>=4.19.0 <8'] }]).length,
    1,
  );
});

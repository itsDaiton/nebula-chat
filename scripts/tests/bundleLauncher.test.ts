import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

type Outcome = { pid?: number; code: number | null; signal: string | null; output: string };

const PLAIN_BUILD = "console.log('plain build', process.pid); process.exitCode = 7;";
const LISTEN = "require('node:http').createServer().listen(0, '127.0.0.1', () => {";

/** Starts the launcher over a bundle whose `start` runs `body`. */
const launch = (body: string, onOutput?: (kill: () => void) => void): Promise<Outcome> => {
  const src = mkdtempSync(join(tmpdir(), 'bundle-launcher-'));
  const bundle = join(src, 'bundle');
  mkdirSync(bundle);
  copyFileSync('scripts/bundleLauncher.cjs', join(bundle, 'app-name.js'));
  writeFileSync(join(src, 'app-name.js'), PLAIN_BUILD);
  writeFileSync(join(bundle, 'app.js'), `exports.start = () => { ${body} };`);
  const child = spawn(process.execPath, [join(bundle, 'app-name.js')]);
  let output = '';
  const collect = (chunk: Buffer): void => {
    output += chunk.toString();
    onOutput?.(() => child.kill('SIGTERM'));
  };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  return new Promise((resolve) => {
    child.on('close', (code, signal) => resolve({ pid: child.pid, code, signal, output }));
  });
};

const failures = {
  'throws while loading': "throw new Error('broken')",
  'rejects while starting': "Promise.reject(new Error('broken'))",
  'exits with an error': "console.error('Error: broken'); process.exit(1)",
  'cannot open its port': "require('node:http').createServer().listen('/nowhere/app.sock')",
};

for (const [name, body] of Object.entries(failures)) {
  test(`a bundle that ${name} is replaced by the plain build, in the same process`, async () => {
    const { pid, code, output } = await launch(body);
    assert.match(output, /Error: .*(broken|nowhere)/);
    assert.match(output, /The bundle failed to start \(exit code 1\); starting the plain build/);
    assert.match(output, new RegExp(`plain build ${pid}\\b`));
    assert.equal(code, 7);
  });
}

test('a crash after the port is open keeps its exit code and does not start the plain build', async () => {
  const { code, output } = await launch(`${LISTEN} process.exit(3); });`);
  assert.equal(code, 3);
  assert.doesNotMatch(output, /plain build/);
});

test('a clean exit before the port is open stays one', async () => {
  const { code, output } = await launch('process.exit(0)');
  assert.equal(code, 0);
  assert.doesNotMatch(output, /plain build/);
});

test('SIGTERM during the boot ends the process', async () => {
  const { signal, output } = await launch(
    "console.log('booting'); setInterval(() => {}, 1000);",
    (kill) => kill(),
  );
  assert.equal(signal, 'SIGTERM');
  assert.doesNotMatch(output, /plain build/);
});

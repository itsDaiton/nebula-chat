import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const HOOK = resolve('.claude/hooks/block-dangerous-bash.sh');

const repoOn = (branch: string): string => {
  const cwd = mkdtempSync(join(tmpdir(), 'bash-guard-'));
  execFileSync('git', ['init', '-q', '-b', branch, cwd]);
  return cwd;
};

const exitCode = (command: string, cwd: string): number | null =>
  spawnSync('bash', [HOOK], { cwd, input: JSON.stringify({ tool_input: { command } }) }).status;

test('a commit on main is refused', () => {
  const main = repoOn('main');
  assert.equal(exitCode('git commit -m x', main), 2);
  assert.equal(exitCode('git add . && git commit -m x', main), 2);
});

test('a commit on a branch, or after making one, goes through', () => {
  assert.equal(exitCode('git commit -m x', repoOn('fix/a')), 0);
  assert.equal(exitCode('git checkout -b fix/a && git commit -m x', repoOn('main')), 0);
  assert.equal(exitCode('git log --grep commit', repoOn('main')), 0);
});

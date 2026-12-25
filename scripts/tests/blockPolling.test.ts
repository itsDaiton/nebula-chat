import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { test } from 'node:test';

const HOOK = resolve('.claude/hooks/block-polling.sh');
const OUTPUT = '/tmp/claude-0/-home-user-nebula-chat/abc/tasks/bga50pcqw.output';
const CHECKS = 'gh api repos/o/r/commits/295de7b/check-runs';

const run = (command: string, background = false) =>
  spawnSync('bash', [HOOK], {
    input: JSON.stringify({ tool_input: { command, run_in_background: background } }),
    encoding: 'utf8',
  });

test('sleeping on a background task is refused, and the message names the way out', () => {
  const fixed = run(`sleep 45; cat ${OUTPUT}`);
  assert.equal(fixed.status, 2);
  assert.match(fixed.stderr, /notified when it exits/);
  assert.equal(run(`until grep -q done ${OUTPUT}; do sleep 2; done; cat ${OUTPUT}`).status, 2);
});

test('sleeping on CI is refused, and the message names the way out', () => {
  const fixed = run(`sleep 120; ${CHECKS}`);
  assert.equal(fixed.status, 2);
  assert.match(fixed.stderr, /subscribe_pr_activity/);
  assert.equal(run(`for i in 1 2 3; do sleep 12; ${CHECKS}; done`).status, 2);
});

test('the same wait in the background goes through', () => {
  assert.equal(run(`until ${CHECKS} | grep -q completed; do sleep 20; done`, true).status, 0);
});

test('one read, a short pause and a sleep on anything else go through', () => {
  assert.equal(run(`cat ${OUTPUT}`).status, 0);
  assert.equal(run(CHECKS).status, 0);
  assert.equal(run(`npx vite & sleep 6; curl localhost:5173; ${CHECKS}`).status, 0);
  assert.equal(run('sleep 60; cat server.log').status, 0);
});

test('a file written through a heredoc may mention a wait; a wait after it still counts', () => {
  const write = `cat > wait.sh <<'EOF'\nsleep 45; cat ${OUTPUT}\nEOF`;
  assert.equal(run(write).status, 0);
  assert.equal(run(`${write}\nsleep 45; cat ${OUTPUT}`).status, 2);
});

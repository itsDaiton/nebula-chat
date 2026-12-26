import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { connectionsFrom, fillEnv } from '../localEnv.ts';

const example = (path: string): string => readFileSync(`${path}.env.example`, 'utf8');

test('the connection strings carry the container credentials, escaped for a URL', () => {
  const rootEnv = fillEnv(example(''), { POSTGRES_PASSWORD: 'p@ss/word', REDIS_PASSWORD: 'r3dis' });
  assert.deepEqual(connectionsFrom(rootEnv), {
    DATABASE_URL: 'postgresql://postgres:p%40ss%2Fword@localhost:5332/postgres',
    REDIS_URL: 'redis://:r3dis@localhost:6380',
  });
});

test('a value is written as is, even with replacement patterns in it', () => {
  assert.equal(
    fillEnv('# SECRET\nSECRET=<x>\nB=2\n', { SECRET: "a$&b$'" }),
    "# SECRET\nSECRET=a$&b$'\nB=2\n",
  );
});

test('a key the example file no longer has is an error', () => {
  assert.throws(() => fillEnv('A=1\n', { B: '2' }), /B is not in the example file/);
});

test('the shipped examples need nothing but an LLM key, and email to deliver', () => {
  const server = fillEnv(example('apps/server/'), {
    DATABASE_URL: 'x',
    REDIS_URL: 'x',
    BETTER_AUTH_SECRET: 'x',
  });
  const worker = fillEnv(example('apps/worker/'), { DATABASE_URL: 'x', REDIS_URL: 'x' });
  const placeholders = `${server}${worker}${example('apps/client/')}`.match(/^\w+=<.*>$/gm);
  assert.deepEqual(placeholders, ['RESEND_API_KEY=<your-resend-api-key-here>']);
});

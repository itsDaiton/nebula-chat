import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { connectionsFrom, fillEnv } from './localEnv.ts';

const read = (path: string): string => readFileSync(path, 'utf8');
const secret = (): string => randomBytes(32).toString('hex');

// Never overwrites: a second run only adds what is missing.
const create = (path: string, values: Record<string, string> = {}): void => {
  if (existsSync(path)) {
    process.stdout.write(`  kept     ${path}\n`);
    return;
  }
  writeFileSync(path, fillEnv(read(`${path}.example`), values), { mode: 0o600 });
  process.stdout.write(`  created  ${path}\n`);
};

create('.env', { REDIS_PASSWORD: secret() });
const connections = connectionsFrom(read('.env'));
create('apps/server/.env', { ...connections, BETTER_AUTH_SECRET: secret() });
create('apps/worker/.env', connections);
create('apps/client/.env');

process.stdout.write('\nNext: set OPENAI_API_KEY (or ANTHROPIC_API_KEY) in apps/worker/.env\n');

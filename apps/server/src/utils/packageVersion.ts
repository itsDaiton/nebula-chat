import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The server always runs from its package directory, so a path resolves against it: its own `package.json`, or the OpenAPI one.
export const readPackageVersion = (path: string) =>
  (JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as { version: string }).version;

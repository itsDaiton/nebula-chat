import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import { CliError } from '@cli/errors';

type ReadOptions<T> = {
  schema: z.ZodType<T>;
  /** What a missing file reads as. */
  empty: T;
  /** Names the file in the error: "a valid <label>". */
  label: string;
  /** What the operator should do about a broken file. */
  hint: string;
};

export const readPrivateJson = async <T>(
  path: string,
  { schema, empty, label, hint }: ReadOptions<T>,
): Promise<T> => {
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return empty;
    throw err;
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new CliError(`${path} is not valid JSON. ${hint}`);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new CliError(
      `${path} is not a valid ${label}: ${z.prettifyError(parsed.error)}\n${hint}`,
    );
  }
  return parsed.data;
};

/** Written owner-only and swapped in by rename, so a crash mid-write never leaves half a file. */
export const savePrivateJson = async (path: string, value: unknown) => {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await chmod(temp, 0o600);
  await rename(temp, path);
};

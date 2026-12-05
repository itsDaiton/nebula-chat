import { join } from 'node:path';
import { z } from 'zod';
import { readPrivateJson } from '@cli/files/privateJson';
import { UsageError } from '@cli/errors';

/** Only http(s), stored without a trailing slash so request paths join onto it cleanly. */
export const serverUrlSchema = z
  .url({ protocol: /^https?$/ })
  .transform((url) => url.replace(/\/+$/, ''));

const configSchema = z.object({
  defaultProfile: z.string().optional(),
  profiles: z.record(z.string(), z.object({ url: serverUrlSchema })).default({}),
});

export type Config = z.infer<typeof configSchema>;
export type CliProfile = { name: string; url: string };

/** `$XDG_CONFIG_HOME/nebula-chat/config.json`, falling back to `~/.config` as the XDG spec does. */
export const configFilePath = (env: Record<string, string | undefined>, homeDir: string) => {
  const base = env.XDG_CONFIG_HOME?.trim() || join(homeDir, '.config');
  return join(base, 'nebula-chat', 'config.json');
};

export const loadConfig = (path: string): Promise<Config> =>
  readPrivateJson(path, {
    schema: configSchema,
    empty: { profiles: {} },
    label: 'config file',
    hint: 'Fix or delete it.',
  });

/** The `--profile` one if given, else the default one. */
export const resolveProfile = (config: Config, requested: string | undefined): CliProfile => {
  const name = requested ?? config.defaultProfile;
  if (name === undefined) {
    throw new UsageError(
      'No profile selected. Add one with `nebula profile add <name> --url <url>`, or pass --profile.',
    );
  }
  const profile = config.profiles[name];
  if (profile === undefined) {
    throw new UsageError(`Unknown profile '${name}'. See \`nebula profile list\`.`);
  }
  return { name, url: profile.url };
};

/** A CLI profile as `profile` commands print it. */
export const profileSummary = (config: Config, name: string, url: string) => ({
  name,
  url,
  default: config.defaultProfile === name,
});

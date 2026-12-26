type Values = Record<string, string>;

/** Sets each key's line in an example file; a key the example lost is an error, never a silent gap. */
export const fillEnv = (example: string, values: Values): string =>
  Object.entries(values).reduce((text, [key, value]) => {
    const line = new RegExp(`^${key}=.*$`, 'm');
    if (!line.test(text)) throw new Error(`${key} is not in the example file`);
    return text.replace(line, () => `${key}=${value}`);
  }, example);

const readEnv = (text: string, key: string): string => {
  const value = new RegExp(`^${key}=(.*)$`, 'm').exec(text)?.[1]?.trim();
  if (!value) throw new Error(`${key} is not set in the root .env`);
  return value;
};

/** The connection strings that match the containers docker-compose.yml starts from this root `.env`. */
export const connectionsFrom = (rootEnv: string) => {
  const part = (key: string) => encodeURIComponent(readEnv(rootEnv, key));
  const login = `${part('POSTGRES_USER')}:${part('POSTGRES_PASSWORD')}`;
  return {
    DATABASE_URL: `postgresql://${login}@localhost:5332/${part('POSTGRES_DB')}`,
    REDIS_URL: `redis://:${part('REDIS_PASSWORD')}@localhost:6380`,
  };
};

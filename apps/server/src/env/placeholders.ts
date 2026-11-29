// Values for the variables the schema requires, for runs that read no real `.env` and open no connection.
const REQUIRED_PLACEHOLDERS = {
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  REDIS_URL: 'redis://localhost:6379',
  BETTER_AUTH_SECRET: 'placeholder-better-auth-secret-never-used',
  BETTER_AUTH_URL: 'http://localhost:3000',
  RESEND_API_KEY: 'placeholder-resend-key',
  EMAIL_FROM: 'Nebula Chat <placeholder@example.com>',
};

// A real value already in the environment wins.
export const fillEnvPlaceholders = () => {
  for (const [name, value] of Object.entries(REQUIRED_PLACEHOLDERS)) {
    process.env[name] ??= value;
  }
};

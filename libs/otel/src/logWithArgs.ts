import type { Logger } from './logger';

/**
 * Writes a third-party logger's message and loose args: Pino v10 takes variadic args only from a literal format string, so extras go in a bound `args` object.
 */
export const logWithArgs = (
  logger: Logger,
  level: 'error' | 'warn' | 'info' | 'debug' | 'trace',
  message: string,
  args: unknown[],
): void => {
  if (args.length === 0) {
    logger[level](message);
    return;
  }
  logger[level]({ args }, message);
};

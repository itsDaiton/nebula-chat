import { levelControlOf } from './levelControl';
import type { LogLevelChange, LogLevelState } from './levelControl';
import type { Logger } from './logger';

const controlOf = (logger: Logger, caller: string) => {
  const control = levelControlOf(logger);
  if (!control) throw new Error(`${caller} needs a logger built by createLogger`);
  return control;
};

/**
 * Changes the root or one component's level on a running logger tree, restoring the boot-time level after `ttlSeconds`;
 * only a root change skips in-flight requests, whose level Fastify fixed at start.
 */
export const changeLogLevel = (logger: Logger, change: LogLevelChange): void => {
  controlOf(logger, 'changeLogLevel').change(change);
};

/** The root's level, then every component's, as this logger tree applies them now. */
export const readLogLevels = (logger: Logger): LogLevelState[] =>
  controlOf(logger, 'readLogLevels').snapshot();

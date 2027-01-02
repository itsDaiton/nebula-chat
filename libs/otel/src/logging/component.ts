import type { LogComponent } from './attributes';
import { levelOverridesOf } from './levelOverrides';

type ComponentParent<T> = {
  child: (bindings: { 'nebula.component': LogComponent }, options?: { level: string }) => T;
};

/**
 * A child logger for one subsystem: binds `nebula.component`, and takes its level from `levelOverrides` or inherits it.
 * An override may sit below the root (Pino filters per instance); derive it from a logger with no component bound yet.
 */
export const componentLogger = <T extends ComponentParent<T>>(
  logger: T,
  component: LogComponent,
): T => {
  const level = levelOverridesOf(logger)[component];
  const bindings = { 'nebula.component': component };
  return level === undefined ? logger.child(bindings) : logger.child(bindings, { level });
};

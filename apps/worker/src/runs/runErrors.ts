import { AppError, isAppError } from '@nebula-chat/errors';

// An Own key that cannot serve (invalid, or rate limited) ends the Run: it is never worked around
// by an Intake or delegate Agent carrying on without its result, nor retried on the Operator key.
export const isRunFatal = (error: unknown): boolean =>
  error instanceof AppError && (error.code === 'InvalidOwnKey' || error.code === 'TooManyRequests');

// The graph wraps a node's error in a MiddlewareError and parallel branches' in an AggregateError;
// an error that speaks for itself, such as an Own key's, is the one to report.
export const findAppError = (error: unknown, depth = 0): AppError | undefined => {
  if (isAppError(error)) return error;
  if (depth > 5) return undefined;
  if (error instanceof AggregateError) {
    return error.errors.map((e) => findAppError(e, depth + 1)).find(Boolean);
  }
  return error instanceof Error ? findAppError(error.cause, depth + 1) : undefined;
};

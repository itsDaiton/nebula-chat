import { AppError } from '@nebula-chat/errors';

// An Own key that cannot serve (invalid, or rate limited) ends the Run: it is never worked around
// by an Intake or delegate Agent carrying on without its result, nor retried on the Operator key.
export const isRunFatal = (error: unknown): boolean =>
  error instanceof AppError && (error.code === 'InvalidOwnKey' || error.code === 'TooManyRequests');

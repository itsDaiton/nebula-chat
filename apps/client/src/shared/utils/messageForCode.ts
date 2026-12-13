import { AppError } from '@nebula-chat/errors';
import type { ErrorCode } from '@nebula-chat/errors';

/** The copy for an AppError's code from `table`, else `fallback` (also for any other error). */
export const messageForCode = (
  error: Error,
  table: Partial<Record<ErrorCode, string>>,
  fallback: string,
) => (error instanceof AppError ? (table[error.code] ?? fallback) : fallback);

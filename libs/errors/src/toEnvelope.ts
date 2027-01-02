import { isAppError } from './appError';
import { INTERNAL_ERROR_ENVELOPE } from './envelope';
import type { ErrorEnvelope } from './envelope';

/** The envelope for any thrown value: an AppError speaks for itself, anything else is `Internal` so raw messages never reach the client. */
export const toErrorEnvelope = (error: unknown): ErrorEnvelope =>
  isAppError(error) ? error.toEnvelope() : INTERNAL_ERROR_ENVELOPE;

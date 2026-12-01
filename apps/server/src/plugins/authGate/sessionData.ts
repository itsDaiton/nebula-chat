import type { FastifyRequest } from 'fastify';
import type { SessionData } from '@nebula-chat/auth';
import { UnauthorizedError } from '@nebula-chat/errors';

// The cast stays here because Fastify augmentation needs a forbidden `interface`.
type RequestWithSession = FastifyRequest & { sessionData: SessionData | null };

/** Attaches the session a gate resolved; `getSessionData` reads it back. */
export const attachSessionData = (req: FastifyRequest, data: SessionData): void => {
  (req as RequestWithSession).sessionData = data;
};

/** Returns the session an Access level's gate attached; throws `UnauthorizedError` if no gate ran. */
export const getSessionData = (req: FastifyRequest): SessionData => {
  const data = (req as RequestWithSession).sessionData;
  if (!data) {
    throw new UnauthorizedError();
  }
  return data;
};

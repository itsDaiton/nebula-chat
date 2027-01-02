import type { z } from 'zod';
import type {
  createSessionSchema,
  sessionIdParamsSchema,
  listSessionsQuerySchema,
} from '@server/modules/session/session.validation';

export type CreateSessionDTO = z.infer<typeof createSessionSchema>;

export type SessionIdParams = z.infer<typeof sessionIdParamsSchema>;

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;

/** Who is creating a Session: a Guest (`isAnonymous`) may not start a Run Session, and only an acting Admin may ask for a mock one. */
export type SessionOwner = {
  id: string;
  isAnonymous?: boolean | null | undefined;
  isActingAdmin: () => Promise<boolean>;
};

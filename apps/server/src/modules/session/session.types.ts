import type { z } from 'zod';
import type {
  createSessionSchema,
  sessionIdParamsSchema,
  listSessionsQuerySchema,
  renameSessionSchema,
  searchSessionsQuerySchema,
} from '@server/modules/session/session.validation';

export type CreateSessionDTO = z.infer<typeof createSessionSchema>;

export type SessionIdParams = z.infer<typeof sessionIdParamsSchema>;

export type RenameSessionDTO = z.infer<typeof renameSessionSchema>;

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;

export type SearchSessionsQuery = z.infer<typeof searchSessionsQuerySchema>;

/** Who is creating a Session: a Guest (`isAnonymous`) may not start a Run Session. */
export type SessionOwner = { id: string; isAnonymous?: boolean | null | undefined };

import type { z } from 'zod';
import type {
  createSessionSchema,
  getSessionSchema,
  getSessionsQuerySchema,
  renameSessionSchema,
  searchSessionsQuerySchema,
} from '@server/modules/session/session.validation';

export type CreateSessionDTO = z.infer<typeof createSessionSchema>;

export type GetSessionParams = z.infer<typeof getSessionSchema>;

export type RenameSessionDTO = z.infer<typeof renameSessionSchema>;

export type GetSessionsQuery = z.infer<typeof getSessionsQuerySchema>;

export type SearchSessionsQuery = z.infer<typeof searchSessionsQuerySchema>;

/** Who is creating a Session: a Guest (`isAnonymous`) may not start a Run Session. */
export type SessionOwner = { id: string; isAnonymous?: boolean | null | undefined };

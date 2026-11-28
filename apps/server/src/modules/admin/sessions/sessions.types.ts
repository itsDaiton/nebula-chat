import type { z } from 'zod';
import type {
  listSessionsQuerySchema,
  sessionIdParamsSchema,
} from '@server/modules/admin/sessions/sessions.validation';

export type SessionIdParams = z.infer<typeof sessionIdParamsSchema>;

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;

export type SessionFilters = Omit<ListSessionsQuery, 'limit' | 'cursor'>;

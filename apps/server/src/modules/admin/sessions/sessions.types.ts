import type { z } from 'zod';
import type { listSessionsQuerySchema } from '@server/modules/admin/sessions/sessions.validation';

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;

export type SessionFilters = Omit<ListSessionsQuery, 'limit' | 'cursor'>;

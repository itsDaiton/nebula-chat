import type { z } from 'zod';
import type { listRunsQuerySchema } from '@server/modules/admin/runs/runs.validation';

export type ListRunsQuery = z.infer<typeof listRunsQuerySchema>;

export type RunFilters = Omit<ListRunsQuery, 'limit' | 'cursor'>;

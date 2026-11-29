import { z } from 'zod';
import { paginationConfig } from '@server/config/pagination.config';

const { defaultLimit, maxLimit } = paginationConfig;

export const limitQuery = (noun: string) =>
  z.coerce
    .number()
    .int()
    .min(1)
    .max(maxLimit)
    .default(defaultLimit)
    .describe(
      `Number of ${noun} to fetch (1-${String(maxLimit)}, default ${String(defaultLimit)})`,
    );

export const cursorQuery = (description = 'The `nextCursor` of the previous page') =>
  z.uuid().optional().describe(description);

import { z } from 'zod';
import { changeLogLevelSchema } from '@server/modules/logLevel/logLevel.validation';

// No `operator`: the services log the acting Admin's name, so a body's is stripped.
export const adminChangeLogLevelSchema = z.union([
  changeLogLevelSchema.pick({ component: true, service: true }).extend({
    revert: z
      .literal(true)
      .describe(
        'Return `component` (or the root) to its boot-time level now, instead of setting `level`',
      ),
  }),
  changeLogLevelSchema.omit({ operator: true }),
]);

import type { z } from 'zod';
import type { adminChangeLogLevelSchema } from '@server/modules/admin/logLevels/logLevels.validation';

export type AdminChangeLogLevelDTO = z.infer<typeof adminChangeLogLevelSchema>;

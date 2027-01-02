import type { z } from 'zod';
import type { modelCatalogResponseSchema } from '@server/modules/model/validation';

export type ModelCatalog = z.input<typeof modelCatalogResponseSchema>;

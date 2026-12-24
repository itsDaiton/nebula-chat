import { metaHelper, tableFeatures } from '@tanstack/react-table';
import type { AdminColumnMeta } from '@/modules/admin/shared/types/types';

// The server pages and orders every admin table, so no client-side row model or feature is needed.
export const adminTableFeatures = tableFeatures({ columnMeta: metaHelper<AdminColumnMeta>() });

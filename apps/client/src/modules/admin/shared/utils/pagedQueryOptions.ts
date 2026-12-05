import { keepPreviousData } from '@tanstack/react-query';
import type { AdminPage } from '@/modules/admin/shared/types/types';

/** An admin table's query: the generated options, the old rows kept while a filter, sort or page changes, and `select` shaping the page. */
export const pagedQueryOptions = <TOptions extends object, TData, TRow>(
  options: TOptions,
  select: (data: TData) => AdminPage<TRow>,
) => ({ ...options, placeholderData: keepPreviousData, select });

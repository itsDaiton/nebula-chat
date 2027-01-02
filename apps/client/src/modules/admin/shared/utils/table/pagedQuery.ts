import { keepPreviousData } from '@tanstack/react-query';
import type { AdminPage } from '@/modules/admin/shared/types/types';

/** A generated list query turned into an `AdminPage` source that keeps the old rows on screen while the next arrive. */
export const pagedQuery = <TOptions extends object, TData, TRow>(
  options: TOptions,
  select: (data: TData) => AdminPage<TRow>,
) => ({ ...options, placeholderData: keepPreviousData, select });

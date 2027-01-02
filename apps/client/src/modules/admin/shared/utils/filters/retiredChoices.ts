import type { RetirableChoice } from '@/modules/admin/shared/types/types';
/** `options` plus a chosen value the catalog no longer lists, shown under its id so it still filters. */
export const withRetiredChoices = (
  options: RetirableChoice[],
  chosen: string | string[] | undefined,
) =>
  [chosen ?? []]
    .flat()
    .reduce(
      (all, value) =>
        all.some((option) => option.value === value) ? all : [...all, { value, label: value }],
      options,
    );

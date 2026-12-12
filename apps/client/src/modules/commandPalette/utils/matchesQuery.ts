import type { PaletteAction } from '@/modules/commandPalette/types/types';
import { normalizeQuery } from '@/modules/commandPalette/utils/normalizeQuery';

export const matchesQuery = (action: PaletteAction, query: string) => {
  const needle = normalizeQuery(query);
  return [action.label, action.group, ...(action.keywords ?? [])]
    .join(' ')
    .toLowerCase()
    .includes(needle);
};

import type { Shortcut } from '@/shared/types/types';

/** The key caps a shortcut prints, after the platform modifier: `['⇧', 'Y']`. */
export const shortcutKeys = ({ key, shift }: Shortcut) => [
  ...(shift ? ['⇧'] : []),
  key.toUpperCase(),
];

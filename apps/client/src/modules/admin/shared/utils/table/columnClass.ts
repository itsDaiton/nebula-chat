import type { AdminColumnMeta } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

// Measured on the table's own width, so an open right panel hides a column just as a narrow window does.
const HIDDEN_WHEN_NARROW = {
  low: '@max-[50rem]/table:hidden',
  medium: '@max-[40rem]/table:hidden',
} as const;

/** The classes a column's cells take from its `meta`: when they leave, and how wide free text may grow. */
export const columnClass = ({ priority, share }: AdminColumnMeta = {}) =>
  // Zero is only the floor: `share` sets the width, and the text cannot push the column wider.
  cn(priority && HIDDEN_WHEN_NARROW[priority], share && ['max-w-0', share]);

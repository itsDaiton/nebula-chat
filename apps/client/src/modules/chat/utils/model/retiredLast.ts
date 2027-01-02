import type { Model } from '@/libs/api/generated/model/model';

/** Retired Models after the rest, each part in its given order. */
export const retiredLast = (options: Model[]) =>
  options.toSorted((a, b) => Number(a.retired) - Number(b.retired));

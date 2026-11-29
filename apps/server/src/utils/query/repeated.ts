import { z } from 'zod';

// A key given once arrives as a string, so it is wrapped before the array is checked.
export const repeatedQuery = <I extends z.ZodType>(item: I, max: number) =>
  z.preprocess(
    (value) => (value === undefined || Array.isArray(value) ? value : [value]),
    z.array(item).min(1).max(max).optional(),
  );

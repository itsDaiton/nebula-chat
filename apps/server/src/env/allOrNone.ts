import type { z } from 'zod';

/** A `.check` that fails boot when some but not all of `keys` are set: a half-configured group is a typo. */
export const allOrNone =
  <K extends string>(keys: readonly K[], message: string) =>
  (ctx: z.core.ParsePayload<Partial<Record<K, unknown>>>) => {
    const set = keys.filter((key) => ctx.value[key] !== undefined);
    if (set.length > 0 && set.length < keys.length) {
      ctx.issues.push({ code: 'custom', message, input: ctx.value });
    }
  };

import { z } from 'zod';

/** Nebula's reasoning effort scale, lowest first; the worker translates a level into the provider's own field. */
export const EFFORT_LEVELS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const;

const effortSchema = z.enum(EFFORT_LEVELS);

export type Effort = z.infer<typeof effortSchema>;

/** The highest effort a Metered user may use. */
const METERED_EFFORT_CAP: Effort = 'medium';

export const withinMeteredCap = (effort: Effort): boolean =>
  EFFORT_LEVELS.indexOf(effort) <= EFFORT_LEVELS.indexOf(METERED_EFFORT_CAP);

/** The Parameters (GLOSSARY.md) asked for; the shape only, since what a Model accepts is `resolveParameters`'s to say. */
export const parametersSchema = z.strictObject({
  effort: effortSchema.exactOptional(),
  temperature: z.number().exactOptional(),
  maxOutput: z.int().exactOptional(),
});

export type ModelParameters = z.infer<typeof parametersSchema>;

/** What a call is made with: `maxOutput` is always known; a Model may take no effort, and an unset temperature is the provider's default. */
export const resolvedParametersSchema = parametersSchema.extend({ maxOutput: z.int() });

export type ResolvedParameters = z.infer<typeof resolvedParametersSchema>;

/** The Parameters a Model accepts beside its `maxOutput`; one left out is refused. */
export const parameterDeclarationSchema = z
  .strictObject({
    effort: z
      .strictObject({
        levels: z.array(effortSchema).min(1).max(EFFORT_LEVELS.length),
        default: effortSchema,
      })
      .exactOptional()
      .describe('Absent on a Model without reasoning'),
    temperature: z
      .strictObject({
        min: z.number(),
        max: z.number(),
        onlyAtEffort: z
          .array(effortSchema)
          .min(1)
          .max(EFFORT_LEVELS.length)
          .exactOptional()
          .describe('The effort levels that take a temperature; absent when all do'),
      })
      .exactOptional()
      .describe('Absent on a Model that fixes its temperature'),
  })
  .refine(({ effort }) => !effort || effort.levels.includes(effort.default), {
    message: 'the default effort must be one of the levels',
  })
  .refine(
    ({ effort, temperature }) =>
      temperature?.onlyAtEffort?.every((level) => effort?.levels.includes(level)) ?? true,
    { message: 'onlyAtEffort must name declared effort levels' },
  );

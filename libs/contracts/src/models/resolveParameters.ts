import type { Model } from './modelCatalog';
import { EFFORT_LEVELS, withinMeteredCap } from './parameters';
import type { Effort, ModelParameters } from './parameters';

/** The part of a catalog Model that decides which Parameters it accepts. */
export type ParameterizedModel = Pick<Model, 'maxOutput' | 'parameters' | 'premium' | 'retired'>;

/** `maxOutput` is always known; a Model may take no effort, and an unset temperature is the provider's default. */
type ResolvedParameters = ModelParameters & { maxOutput: number };

export type ParameterRefusal =
  | { reason: 'retired' | 'premium' }
  | {
      reason: 'undeclared' | 'outOfRange' | 'needsOtherEffort' | 'aboveMeteredCap';
      parameter: keyof ModelParameters;
    };

type ParameterResolution =
  { ok: true; parameters: ResolvedParameters } | { ok: false; refusal: ParameterRefusal };

const defaultEffort = (
  { parameters: { effort } }: ParameterizedModel,
  metered: boolean,
): Effort | undefined => {
  if (!effort || !metered || withinMeteredCap(effort.default)) return effort?.default;
  // The scale is ordered, a declaration's levels need not be.
  return EFFORT_LEVELS.filter(
    (level) => effort.levels.includes(level) && withinMeteredCap(level),
  ).at(-1);
};

const refusalOf = (
  { maxOutput, parameters: declared, premium, retired }: ParameterizedModel,
  requested: ModelParameters,
  effort: Effort | undefined,
  metered: boolean,
): ParameterRefusal | undefined => {
  if (retired) return { reason: 'retired' };
  if (premium && metered) return { reason: 'premium' };

  if (requested.effort !== undefined) {
    if (!declared.effort) return { reason: 'undeclared', parameter: 'effort' };
    if (!declared.effort.levels.includes(requested.effort))
      return { reason: 'outOfRange', parameter: 'effort' };
    if (metered && !withinMeteredCap(requested.effort))
      return { reason: 'aboveMeteredCap', parameter: 'effort' };
  }

  if (requested.temperature !== undefined) {
    if (!declared.temperature) return { reason: 'undeclared', parameter: 'temperature' };
    const { min, max, onlyAtEffort } = declared.temperature;
    if (requested.temperature < min || requested.temperature > max)
      return { reason: 'outOfRange', parameter: 'temperature' };
    if (onlyAtEffort && !(effort && onlyAtEffort.includes(effort)))
      return { reason: 'needsOtherEffort', parameter: 'temperature' };
  }

  if (
    requested.maxOutput !== undefined &&
    (requested.maxOutput < 1 || requested.maxOutput > maxOutput)
  )
    return { reason: 'outOfRange', parameter: 'maxOutput' };

  return undefined;
};

/** What a call on `model` is made with, or why the request is refused: nothing is dropped silently (ADR-0041). */
export const resolveParameters = (
  model: ParameterizedModel,
  requested: ModelParameters,
  { metered }: { metered: boolean },
): ParameterResolution => {
  const effort = requested.effort ?? defaultEffort(model, metered);
  const refusal = refusalOf(model, requested, effort, metered);
  if (refusal) return { ok: false, refusal };

  return {
    ok: true,
    parameters: {
      ...requested,
      ...(effort && { effort }),
      maxOutput: requested.maxOutput ?? model.maxOutput,
    },
  };
};

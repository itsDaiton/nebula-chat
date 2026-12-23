import type { Model } from './modelCatalog';
import { EFFORT_LEVELS, withinMeteredCap } from './parameters';
import type { Effort, ModelParameters } from './parameters';

/** The part of a catalog Model that decides which Parameters it accepts. */
export type ParameterizedModel = Pick<Model, 'maxOutput' | 'parameters' | 'premium' | 'retired'>;

/** `maxOutput` is always known; a Model may take no effort, and an unset temperature is the provider's default. */
export type ResolvedParameters = ModelParameters & { maxOutput: number };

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

type ParameterReason = Extract<ParameterRefusal, { parameter: unknown }>['reason'];

const effortRefusal = (
  declared: ParameterizedModel['parameters']['effort'],
  effort: Effort | undefined,
  metered: boolean,
): ParameterReason | undefined => {
  if (effort === undefined) return undefined;
  if (!declared) return 'undeclared';
  if (!declared.levels.includes(effort)) return 'outOfRange';
  return metered && !withinMeteredCap(effort) ? 'aboveMeteredCap' : undefined;
};

const temperatureRefusal = (
  declared: ParameterizedModel['parameters']['temperature'],
  temperature: number | undefined,
  effort: Effort | undefined,
): ParameterReason | undefined => {
  if (temperature === undefined) return undefined;
  if (!declared) return 'undeclared';
  const { min, max, onlyAtEffort } = declared;
  if (temperature < min || temperature > max) return 'outOfRange';
  return onlyAtEffort?.some((level) => level === effort) === false ? 'needsOtherEffort' : undefined;
};

const refusalOf = (
  { maxOutput, parameters: declared, premium, retired }: ParameterizedModel,
  requested: ModelParameters,
  effort: Effort | undefined,
  metered: boolean,
): ParameterRefusal | undefined => {
  if (retired) return { reason: 'retired' };
  if (premium && metered) return { reason: 'premium' };

  const { temperature, maxOutput: output = maxOutput } = requested;
  const reasons = [
    ['effort', effortRefusal(declared.effort, requested.effort, metered)],
    ['temperature', temperatureRefusal(declared.temperature, temperature, effort)],
    ['maxOutput', output < 1 || output > maxOutput ? 'outOfRange' : undefined],
  ] as const;
  for (const [parameter, reason] of reasons) if (reason) return { reason, parameter };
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
